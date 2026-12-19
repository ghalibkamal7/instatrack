const { handleMediaProxy } = require('../server/proxy');

module.exports = async (req, res) => {
  return handleMediaProxy(req, res);
};
