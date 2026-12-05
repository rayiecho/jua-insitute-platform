// Runs learners' Python in the browser (Pyodide, served from /pyodide), in a worker so a
// program that never ends can be stopped without freezing the page. Used by
// components/code/python.ts. Each run starts with a fresh set of names.
import { loadPyodide } from '/pyodide/pyodide.mjs';

const ready = loadPyodide({ indexURL: '/pyodide/' }).then((py) => {
  self.postMessage({ type: 'ready' });
  return py;
});
ready.catch((err) => self.postMessage({ type: 'failed', text: String(err && err.message ? err.message : err) }));

self.onmessage = async (e) => {
  const { id, code, stdin } = e.data;
  let py;
  try {
    py = await ready;
  } catch (err) {
    self.postMessage({ id, type: 'error', text: `Python could not start: ${err && err.message ? err.message : err}` });
    return;
  }
  // input() reads these lines one by one; after the last one it gets "end of input".
  const lines = String(stdin ?? '').split('\n');
  if (lines.at(-1) === '') lines.pop();
  let next = 0;
  py.setStdin({ stdin: () => (next < lines.length ? lines[next++] : undefined), autoEOF: true });
  py.setStdout({ batched: (text) => self.postMessage({ id, type: 'out', text }) });
  py.setStderr({ batched: (text) => self.postMessage({ id, type: 'err', text }) });
  const names = py.globals.get('dict')();
  try {
    await py.runPythonAsync(code, { globals: names, filename: 'main.py' });
    self.postMessage({ id, type: 'done' });
  } catch (err) {
    self.postMessage({ id, type: 'error', text: String(err && err.message ? err.message : err) });
  } finally {
    names.destroy();
  }
};
