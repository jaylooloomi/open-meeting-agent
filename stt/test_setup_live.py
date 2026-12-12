import hashlib
import io
import json
from pathlib import Path
import tempfile
import types
import unittest
from unittest.mock import patch

import setup_live


class ModelDownloadTests(unittest.TestCase):
    def run_setup(self, directory, assets, download):
        with patch.object(setup_live, 'ASSETS', assets), patch.object(setup_live, 'urlopen', download), patch.dict('sys.modules', {'paraformer': types.SimpleNamespace(Paraformer=lambda _: None)}), patch('sys.stdout', new_callable=io.StringIO) as output:
            setup_live.setup(directory)
        return output.getvalue()

    def test_completed_files_are_reused_and_missing_files_report_real_progress(self):
        with tempfile.TemporaryDirectory() as d:
            content=b'local model fixture'
            checksum=hashlib.sha256(content).hexdigest()
            assets=[('one.onnx', 'https://model.example/one', checksum)]
            response=io.BytesIO(content);response.headers={'Content-Length':str(len(content))}
            text=self.run_setup(d, assets, lambda *a, **k: response)
            event=next(json.loads(line) for line in text.splitlines() if line.startswith('{'))
            self.assertEqual(event['downloaded'], len(content))
            self.assertEqual(event['total'], len(content))
            self.assertEqual((Path(d)/'one.onnx').read_bytes(),content)
            self.run_setup(d, assets, lambda *a, **k: self.fail('completed models must not be redownloaded'))

    def test_failed_download_keeps_completed_models_and_retry_finishes_missing_model(self):
        with tempfile.TemporaryDirectory() as d:
            content=b'verified';checksum=hashlib.sha256(content).hexdigest()
            assets=[('one.onnx','https://model.example/one',checksum),('two.onnx','https://model.example/two',checksum)]
            def first(url, **kwargs):
                if url.endswith('/two'):
                    raise OSError('offline')
                response=io.BytesIO(content);response.headers={};return response
            with self.assertRaises(OSError):
                self.run_setup(d,assets,first)
            self.assertEqual((Path(d)/'one.onnx').read_bytes(),content)
            self.assertFalse((Path(d)/'two.onnx').exists())
            def retry(url, **kwargs):
                self.assertTrue(url.endswith('/two'))
                response=io.BytesIO(content);response.headers={};return response
            self.run_setup(d,assets,retry)
            self.assertEqual((Path(d)/'two.onnx').read_bytes(),content)

    def test_checksum_failure_never_installs_unverified_bytes(self):
        with tempfile.TemporaryDirectory() as d:
            response=io.BytesIO(b'corrupt');response.headers={}
            with self.assertRaisesRegex(RuntimeError,'Checksum mismatch'):
                self.run_setup(d,[('one.onnx','https://model.example/one',hashlib.sha256(b'valid').hexdigest())],lambda *a, **k:response)
            self.assertFalse((Path(d)/'one.onnx').exists())

    def test_only_explicit_multilingual_setup_may_download_whisper(self):
        calls=[]
        with patch.dict('sys.modules',{'faster_whisper':types.SimpleNamespace(WhisperModel=lambda *a, **k:calls.append((a,k)))}):
            setup_live.setup_language('models','zh')
            self.assertEqual(calls,[])
            setup_live.setup_language('models','en')
        self.assertEqual(calls[0][0],('large-v3-turbo',))
        self.assertFalse(calls[0][1]['local_files_only'])


if __name__ == '__main__':
    unittest.main()
