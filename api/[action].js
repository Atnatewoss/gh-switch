module.exports = async (req, res) => {
  const { handle } = await import('../auth.mjs')
  return handle(req, res)
}
