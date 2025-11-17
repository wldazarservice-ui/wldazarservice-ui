import './index.css';

// The Ds solutions SPA is delivered entirely through public/index.html.
// We keep this lightweight module so CRA's tooling remains satisfied when running npm scripts.
if (process.env.NODE_ENV !== 'production') {
  console.info('Ds solutions SPA is served directly from public/index.html.');
}
