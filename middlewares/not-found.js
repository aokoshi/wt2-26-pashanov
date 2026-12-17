function notFound(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      error: 'NotFound',
      message: `No route for ${req.method} ${req.originalUrl}`,
    });
  }

  return res.status(404).render('error', {
    title: 'Page Not Found',
    status: 404,
    message: `No page found at ${req.method} ${req.originalUrl}.`,
  });
}

module.exports = notFound;