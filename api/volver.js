// Es una landing: cualquier dirección que no exista vuelve al sitio (ver "rewrites" en vercel.json)
module.exports = (req, res) => { res.setHeader('Cache-Control', 'no-store'); res.redirect(302, 'https://www.menda.agency/projects/ayrproducciones/'); };
