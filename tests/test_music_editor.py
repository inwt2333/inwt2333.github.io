import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import music_editor as editor
import music_build
from music_build import build_music


class MusicEditorTest(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.track = {'title': '小提琴协奏曲', 'artist': '演奏者', 'room': 'classical', 'note': '第一行\n第二行 <script>只是文字</script>', 'excerpt': '喜欢的一小段', 'tags': ['协奏曲'], 'sourceId': '186016'}

    def save(self, **changes):
        return editor.save_edit(self.root, {'revision': editor.read_state(self.root)['revision'], 'track': {**self.track, **changes}})

    def test_link_forms_and_untrusted_urls(self):
        for text in ['186016', 'https://music.163.com/song?id=186016', 'https://music.163.com/#/song?id=186016', '分享歌曲 https://music.163.com/m/song?id=186016&userid=1 （来自网易云）', 'https://music.163.com/song/186016/']:
            self.assertEqual(editor.extract_song_id(text), '186016')
        for text in ['https://example.com/song?id=186016', 'https://music.163.com/playlist?id=186016', 'https://music.163.com.evil.test/song?id=186016', 'https://music.163.com:8080/song?id=186016', 'https://127.0.0.1/song?id=186016']:
            with self.assertRaises(ValueError):
                editor.extract_song_id(text)

    def test_save_edit_delete_and_build(self):
        state = self.save(room='roaming', playbackSourceId='https://music.163.com/song?id=573579809')
        identifier = state['tracks'][0]['id']
        self.assertEqual(state['tracks'][0]['room'], 'roaming')
        self.assertEqual(state['tracks'][0]['playbackSourceId'], '573579809')
        self.assertEqual(json.loads((self.root/'music/collection.json').read_text(encoding='utf8'))['tracks'][0]['note'], self.track['note'])
        self.assertEqual(json.loads((self.root/'music/collection.json').read_text(encoding='utf8'))['tracks'][0]['excerptLines'], [{'text': self.track['excerpt'], 'translation': ''}])
        for path in ['music/index.html', 'music/classical/index.html', 'music/japanese/index.html', 'music/roaming/index.html']:
            self.assertTrue((self.root/path).is_file())
        edited = editor.save_edit(self.root, {'revision':state['revision'], 'id':identifier, 'track':{**self.track, 'note':''}})
        self.assertEqual(edited['tracks'][0]['note'], '')
        deleted = editor.save_edit(self.root, {'revision':edited['revision'], 'id':identifier, 'action':'delete'})
        self.assertEqual(deleted['tracks'], [])

    def test_conflict_duplicate_and_featured(self):
        self.save(featured=True)
        with self.assertRaises(editor.EditConflict):
            editor.save_edit(self.root, {'revision':'stale', 'track':self.track})
        with self.assertRaises(ValueError):
            self.save()
        state = self.save(sourceId='186017', featured=True)
        self.assertEqual(sum(t['featured'] for t in state['tracks']), 1)

    def test_original_and_optional_translation_stay_paired(self):
        lines = [{'text': 'Aux Champs Elysées', 'translation': '在香榭丽舍大街'},
                 {'text': 'One more side', 'translation': ''}]
        state = self.save(excerptLines=lines)
        self.assertEqual(state['tracks'][0]['excerptLines'], lines)
        self.assertNotIn('excerpt', state['tracks'][0])
        self.assertEqual(json.loads((self.root/'music/collection.json').read_text(encoding='utf8'))['tracks'][0]['excerptLines'], lines)

    def test_failed_build_keeps_original_library_and_index(self):
        self.save()
        files = [self.root/'music/classical/index.html', self.root/'music/collection.json']
        before = [f.read_bytes() for f in files]
        write_bytes = music_build.write_bytes
        def reject_catalog(path, content):
            if path == files[1]:
                self.assertNotEqual(files[0].read_bytes(), before[0])
                raise OSError('disk full')
            write_bytes(path, content)
        with patch.object(music_build, 'write_bytes', side_effect=reject_catalog):
            with self.assertRaises(OSError):
                self.save(sourceId='186017')
        self.assertEqual([f.read_bytes() for f in files], before)

    def test_legacy_migration_and_unchanged_rooms(self):
        catalog = self.root/'music/collection.json'
        legacy = self.root/'music/library.json'
        legacy.parent.mkdir()
        original = {'version': 1, 'tracks': [{**self.track, 'id': 'original'}]}
        legacy.write_text(json.dumps(original), encoding='utf8')
        catalog.write_text('{"version":1,"tracks":[]}', encoding='utf8')
        with self.assertRaisesRegex(ValueError, '核对'):
            build_music(self.root)
        self.assertTrue(legacy.exists())
        self.assertEqual(json.loads(catalog.read_text())['tracks'], [])
        catalog.unlink()
        self.assertEqual(build_music(self.root), original)
        self.assertFalse(legacy.exists())
        self.assertEqual(json.loads(catalog.read_bytes()), original)
        with patch.object(music_build, 'write_bytes', wraps=music_build.write_bytes) as writes:
            self.save(room='chinese', sourceId='186017')
        self.assertEqual({call.args[0] for call in writes.call_args_list}, {catalog, catalog.parent/'chinese/index.html'})

    def test_concurrent_saves_with_one_revision(self):
        payload = {'revision': editor.read_state(self.root)['revision'], 'track': self.track}
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = [pool.submit(editor.save_edit, self.root, payload) for _ in range(2)]
        self.assertEqual(sum(isinstance(result.exception(), editor.EditConflict) for result in results), 1)
        self.assertEqual(sum(result.exception() is None for result in results), 1)
        self.assertEqual(len(editor.read_state(self.root)['tracks']), 1)

    def test_invalid_metadata_is_rejected_before_writing(self):
        for change in [{'title':''}, {'room':'other'}, {'cover':'javascript:alert(1)'}, {'url':'https://example.com'}, {'url':'https://music.163.com/song?id=1'}, {'playbackSourceId':'https://example.com/song?id=2'}, {'tags':'not a list'}, {'duration':-1}, {'date':'2026-02-30'}, {'excerpt':'a' * 601}, {'excerptLines':'bad'}, {'excerptLines':[{'text':'', 'translation':'译文'}]}, {'excerptLines':[{'text':'a' * 241}]}, {'excerptLines':[{'text':'a\nb'}]}, {'excerptLines':[{'text':'a'}] * 31}]:
            with self.assertRaises(ValueError):
                self.save(**change)
        self.assertFalse((self.root/'music/collection.json').exists())

    def test_essay_link_survives_edit_and_build(self):
        url = '/post/2026-11-10-流浪的小行星/'
        state = self.save(noteUrl=url)
        self.assertEqual(state['tracks'][0]['noteUrl'], url)
        self.assertEqual(json.loads((self.root/'music/collection.json').read_bytes())['tracks'][0]['noteUrl'], url)
        for invalid in ['https://evil.test/post/a/', '//evil.test/post/a/', '/post/../a/', '/post/a/?x=1', 'javascript:alert(1)']:
            with self.assertRaises(ValueError):
                editor.validate_track({**self.track, 'noteUrl': invalid})

    def test_redirect_cannot_leave_music_hosts(self):
        with self.assertRaises(ValueError):
            editor.MusicRedirect().redirect_request(None, None, 302, '', {}, 'http://127.0.0.1/private')

    def test_empty_build_has_no_fabricated_collection(self):
        build_music(self.root)
        self.assertEqual(json.loads((self.root/'music/collection.json').read_text(encoding='utf8'))['tracks'], [])


if __name__ == '__main__':
    unittest.main()
