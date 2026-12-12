import base64
import io
import json
import sys
import unittest
from unittest.mock import patch, MagicMock
sys.path.insert(0, 'Backend')
from flask import Flask
from PIL import Image
from decoration_generation import build_prompt, decoration_api, decode_photo
from decoration_layout import normalize_layout


def sample_image():
    output = io.BytesIO()
    Image.new('RGB', (64, 64), 'green').save(output, 'PNG')
    return output.getvalue()


class GenerationTests(unittest.TestCase):
    def setUp(self):
        self.env_patch = patch.dict('os.environ', {'IMAGE_PROVIDER':'pollinations'})
        self.env_patch.start()
        self.addCleanup(self.env_patch.stop)
        app = Flask(__name__)
        app.register_blueprint(decoration_api)
        self.client = app.test_client()
        self.data = dict(theme='Birthday', seating='Theatre', style_id='pastel', length=40, width=30,
            blocks=[dict(name='Stage', type='stage', x=1, y=2, w=10, h=5, seats=0),
                    dict(name='Chair #1', type='furniture', x=2, y=10, w=1.6, h=1.6, seats=1)])

    def test_prompt_preserves_mapping_and_theatre(self):
        prompt, _ = build_prompt(self.data)
        for expected in ('"x":1.0', '"w":10.0', 'Do not invent', 'isometric view',
                         'orthographic', 'Theatre seating: individual chairs', 'NO round tables',
                         '1 furniture objects and 1 mapped seats', 'No seating-area table decor'):
            self.assertIn(expected, prompt)
        self.assertNotIn('table linens and small centerpieces', prompt)

    def test_each_theme_has_dynamic_valid_concepts(self):
        for theme in ('Birthday', 'Wedding', 'Housewarming', 'Corporate'):
            result = self.client.post('/api/decoration-plan', json=self.data | {'theme':theme})
            self.assertEqual(result.status_code, 200)
            styles = result.json['styles']
            self.assertTrue(20 <= len(styles) <= 30)
            self.assertEqual(len({s['id'] for s in styles}), len(styles))
            for style in styles:
                self.assertNotIn('image', style)
                self.assertIn('Theatre styling', style['description'])
                prompt, _ = build_prompt(self.data | {'theme':theme, 'style_id':style['id']})
                self.assertIn(theme, prompt)
                self.assertIn(style['name'], prompt)

    def test_validation(self):
        for change in [dict(blocks=[]), dict(length=-1), dict(width='NaN'), dict(style_id='unknown'),
                       dict(seating='invalid'), dict(brief='x'*1201)]:
            self.assertEqual(self.client.post('/api/decoration-image', json=self.data | change).status_code, 400)

    def test_bounds_overlap_and_theatre_mismatch(self):
        for block in [dict(name='Bad', type='zone', x=29,y=0,w=4,h=3),
                      dict(name='Food', type='zone', x=1,y=2,w=3,h=3),
                      dict(name='Round Table', type='furniture', x=1,y=20,w=5,h=5,seats=8),
                      dict(name='Aisle', type='aisle', x=2,y=10,w=3,h=5)]:
            data = self.data | {'blocks': self.data['blocks'] + [block]}
            result = self.client.post('/api/decoration-plan', json=data)
            self.assertFalse(result.json['valid'])
            with patch('decoration_generation.urlopen') as call:
                self.assertEqual(self.client.post('/api/decoration-image', json=data).status_code, 400)
                call.assert_not_called()

    def test_circulation_regions_can_meet(self):
        data = self.data | {'blocks': [dict(name='Aisle',type='aisle',x=2,y=10,w=3,h=20),
                                      dict(name='Entrance',type='zone',x=2,y=28,w=3,h=4)]}
        self.assertEqual(normalize_layout(data)['issues'], [])

    def test_photo_prompt_preserves_camera(self):
        prompt, _ = build_prompt(self.data | {'reference_image':True, 'photo_orientation':'bottom'})
        self.assertIn('Edit the FIRST supplied', prompt)
        self.assertIn('bottom edge', prompt)
        self.assertIn('SECOND image is a top-down mapping guide', prompt)
        self.assertNotIn('Use an orthographic', prompt)

    def test_photo_decode_and_reject_invalid(self):
        self.assertTrue(decode_photo('data:image/png;base64,' + base64.b64encode(sample_image()).decode()).startswith(b'\xff\xd8'))
        for value in ('data:image/png;base64,bad!', 'data:image/svg+xml;base64,AAAA', 'not-an-image'):
            with self.assertRaises(ValueError):
                decode_photo(value)

    def test_missing_key(self):
        with patch.dict('os.environ', {'POLLINATIONS_API_KEY':''}):
            self.assertEqual(self.client.post('/api/decoration-image',json=self.data).status_code,503)

    def test_edit_request_with_photo_and_blueprint(self):
        response = MagicMock()
        response.read.return_value = json.dumps({'data':[{'b64_json':base64.b64encode(sample_image()).decode()}]}).encode()
        photo = 'data:image/png;base64,' + base64.b64encode(sample_image()).decode()
        with patch.dict('os.environ', {'POLLINATIONS_API_KEY':'test-secret'}), patch('decoration_generation.urlopen') as call:
            call.return_value.__enter__.return_value = response
            for source in (None, photo):
                result = self.client.post('/api/decoration-image',json=self.data | {'reference_image':source})
                self.assertEqual(result.status_code,200)
                self.assertTrue(result.json['image'].startswith('data:image/png;base64,'))
                self.assertNotIn('test-secret',result.get_data(as_text=True))
                req = call.call_args.args[0]
                self.assertEqual(req.full_url,'https://gen.pollinations.ai/v1/images/edits')
                self.assertEqual(req.method,'POST')
                self.assertIn(b'filename="layout.png"',req.data)
                self.assertEqual(b'filename="venue.jpg"' in req.data,bool(source))
                self.assertEqual(result.json['view'],'photo' if source else 'isometric')

    def test_provider_failure(self):
        with patch.dict('os.environ', {'POLLINATIONS_API_KEY':'test'}), patch('decoration_generation.urlopen',side_effect=TimeoutError):
            self.assertEqual(self.client.post('/api/decoration-image',json=self.data).status_code,504)
        with patch.dict('os.environ', {'POLLINATIONS_API_KEY':'test'}), patch('decoration_generation.urlopen') as call:
            call.return_value.__enter__.return_value.read.return_value = b'not an image response'
            self.assertEqual(self.client.post('/api/decoration-image',json=self.data).status_code,502)

    def test_local_generation_never_calls_paid_api(self):
        with patch.dict('os.environ', {'IMAGE_PROVIDER':'local', 'POLLINATIONS_API_KEY':''}), patch('decoration_generation.generate_local',return_value=sample_image()) as local, patch('decoration_generation.urlopen') as remote:
            result = self.client.post('/api/decoration-image',json=self.data)
            self.assertEqual(result.status_code,200)
            self.assertEqual(result.json['provider'],'local')
            self.assertIn('individual theatre chair rows',local.call_args.args[0])
            remote.assert_not_called()

    def test_local_setup_failure_is_actionable(self):
        with patch.dict('os.environ', {'IMAGE_PROVIDER':'local'}), patch('decoration_generation.generate_local',side_effect=RuntimeError('Run setup-local-generator.ps1')):
            result = self.client.post('/api/decoration-image',json=self.data)
            self.assertEqual(result.status_code,503)
            self.assertIn('setup-local-generator.ps1',result.json['error'])

if __name__ == '__main__':
    unittest.main()
