const apiPort = process.env.TAKTGRID_API_PORT || '5000';

module.exports = {
  '/api/**': {
    target: `http://127.0.0.1:${apiPort}`,
    secure: false,
    changeOrigin: true
  }
};