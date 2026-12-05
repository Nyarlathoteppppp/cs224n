"""Local preview server that disables browser caching, so edited scripts show up on a normal reload.
Readers do not need it: the site works by double-clicking index.html.

    python3 tools/serve.py [port]        # default 8224, serves the project root on 127.0.0.1
"""
import functools
import http.server
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        self.range_length = None
        path = self.translate_path(self.path)
        byte_range = re.fullmatch(r'bytes=(\d*)-(\d*)', self.headers.get('Range', ''))
        if (not path.endswith('.mp4') or not byte_range or not any(byte_range.groups())
                or self.headers.get('If-Range') or not os.path.isfile(path)):
            return super().send_head()

        # Chrome seeks to a teaching step by requesting a slice of the video.
        source = open(path, 'rb')
        size = os.fstat(source.fileno()).st_size
        first, last = byte_range.groups()
        if first:
            start = int(first)
            end = min(int(last), size - 1) if last else size - 1
        else:
            start, end = max(0, size - int(last)), size - 1
        if start > end:
            source.close()
            self.send_response(416)
            self.send_header('Content-Range', f'bytes */{size}')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return None

        source.seek(start)
        self.range_length = end - start + 1
        self.send_response(206)
        self.send_header('Accept-Ranges', 'bytes')
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(self.range_length))
        self.send_header('Content-Type', 'video/mp4')
        self.end_headers()
        return source

    def copyfile(self, source, outputfile):
        if self.range_length is None:
            return super().copyfile(source, outputfile)
        remaining = self.range_length
        while remaining:
            chunk = source.read(min(remaining, 64 * 1024))
            if not chunk:
                break
            outputfile.write(chunk)
            remaining -= len(chunk)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        super().end_headers()

    def log_message(self, format, *args):   # keep the preview log quiet except for errors
        if len(args) > 1 and str(args[1]).startswith(('4', '5')):
            super().log_message(format, *args)


if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8224
    handler = functools.partial(NoCacheHandler, directory=ROOT)
    with http.server.ThreadingHTTPServer(('127.0.0.1', port), handler) as httpd:
        print('serving %s at http://127.0.0.1:%d/' % (ROOT, httpd.server_port), flush=True)
        httpd.serve_forever()
