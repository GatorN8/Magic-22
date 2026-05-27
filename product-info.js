export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const inputUrl = req.query.url;
  if (!inputUrl) {
    return res.status(200).json({ ok: true, message: 'Magic HQ product autofill endpoint is live. Add ?url=https://example.com/product to test.' });
  }

  let productUrl;
  try { productUrl = new URL(String(inputUrl).startsWith('http') ? inputUrl : `https://${inputUrl}`); }
  catch { return res.status(400).json({ ok: false, error: 'Invalid URL' }); }

  try {
    const response = await fetch(productUrl.toString(), {
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      }
    });
    const html = await response.text();
    const parsed = parseProductHtml(html, productUrl);
    return res.status(200).json({ ok: true, partial: !parsed.price, productLink: productUrl.toString(), ...parsed });
  } catch (error) {
    return res.status(200).json({
      ok: true,
      partial: true,
      productLink: productUrl.toString(),
      shop: guessShop(productUrl.hostname),
      name: guessName(productUrl),
      category: guessCategory(productUrl.toString()),
      notes: 'Autofill could not read this page. The item was saved and can be edited manually.'
    });
  }
}

function parseProductHtml(html, url) {
  const jsonLd = readJsonLd(html);
  const title = clean(jsonLd?.name || meta(html, 'og:title') || meta(html, 'twitter:title') || tag(html, 'title') || guessName(url));
  const description = clean(jsonLd?.description || meta(html, 'og:description') || meta(html, 'twitter:description') || meta(html, 'description') || '');
  const image = jsonLd?.image?.url || (Array.isArray(jsonLd?.image) ? jsonLd.image[0] : jsonLd?.image) || meta(html, 'og:image') || meta(html, 'twitter:image') || '';
  const offers = Array.isArray(jsonLd?.offers) ? jsonLd.offers[0] : jsonLd?.offers;
  const price = cleanPrice(offers?.price || offers?.lowPrice || jsonLd?.price || meta(html, 'product:price:amount') || meta(html, 'og:price:amount') || meta(html, 'twitter:data1') || findPriceNearKeywords(html) || findPrice(html));
  return { name: stripShop(title), creator: findCreator(title, description), shop: guessShop(url.hostname), price, image: image ? absolutize(image, url) : '', category: guessCategory(`${title} ${description} ${url.pathname}`), notes: description ? description.slice(0, 500) : '' };
}
function readJsonLd(html) { const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]; for (const block of blocks) { try { const data = JSON.parse(block[1].trim()); const items = Array.isArray(data) ? data : [data, ...(data['@graph'] || [])]; const product = items.find(x => String(x?.['@type'] || '').toLowerCase().includes('product')) || items[0]; if (product) return product; } catch {} } return null; }
function meta(html, name) { const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); const patterns = [new RegExp(`<meta[^>]+property=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i'), new RegExp(`<meta[^>]+name=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`, 'i'), new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+property=["']${escaped}["'][^>]*>`, 'i'), new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+name=["']${escaped}["'][^>]*>`, 'i')]; for (const p of patterns) { const m = html.match(p); if (m) return decode(m[1]); } return ''; }
function tag(html, name) { const m = html.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i')); return m ? decode(m[1]) : ''; }
function findPriceNearKeywords(html) { const text = decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')); const keyword = text.match(/(?:price|sale|regular|amount|usd)[^$]{0,80}\$\s?([0-9]{1,4}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/i); return keyword ? keyword[1] : ''; }
function findPrice(html) { const text = decode(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')); const candidates = [...text.matchAll(/\$\s?([0-9]{1,4}(?:,[0-9]{3})*(?:\.[0-9]{2})?)/g)].map(m => m[1]); return candidates[0] || ''; }
function cleanPrice(v) { const m = String(v || '').replace(/,/g, '').match(/([0-9]+(?:\.[0-9]{1,2})?)/); return m ? m[1] : ''; }
function findCreator(title, description) { const text = `${title} ${description}`; const by = text.match(/\bby\s+([^|–—\-:()]{2,80})/i); return by ? clean(by[1]).replace(/\s+(Magic|Trick|Download|DVD|Video).*$/i, '').trim() : ''; }
function guessShop(hostname) { const h = hostname.toLowerCase(); if (h.includes('penguinmagic')) return 'Penguin Magic'; if (h.includes('alakazam')) return 'Alakazam Magic'; if (h.includes('vanishinginc')) return 'Vanishing Inc.'; if (h.includes('theory11')) return 'Theory11'; if (h.includes('ellusionist')) return 'Ellusionist'; if (h.includes('murphysmagic')) return "Murphy's Magic"; if (h.includes('tccmagic')) return 'TCC Magic'; if (h.includes('tangomagic')) return 'Tango Magic'; if (h.includes('youtube')) return 'YouTube'; return 'Other'; }
function guessCategory(text) { const t = String(text || '').toLowerCase(); if (/(coin|dollar|half|quarter|penny|shell|flipper|scotch|soda|okito)/.test(t)) return 'Coin Magic'; if (/(card|deck|bicycle|packet|aces|monte|brainwave)/.test(t)) return 'Card Magic'; if (/(mental|prediction|mind|thought|psychic|book test)/.test(t)) return 'Mentalism'; if (/(fire|flame|flash|burn)/.test(t)) return 'Fire / Visual'; if (/(kid|children|sponge|silk)/.test(t)) return 'Kids / Family'; if (/(lecture|download|dvd|book|course)/.test(t)) return 'Learning Resource'; return 'General Magic'; }
function guessName(url) { const part = url.pathname.split('/').filter(Boolean).pop() || url.hostname; return decodeURIComponent(part).replace(/[-_]+/g, ' ').replace(/\.html?$/i, '').trim(); }
function stripShop(title) { return clean(title).replace(/\s*[|–—-]\s*(Penguin Magic|Alakazam Magic|Vanishing Inc\.?|Theory11|Ellusionist).*$/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim(); }
function absolutize(src, base) { try { return new URL(src, base).toString(); } catch { return src; } }
function clean(v) { return decode(String(v || '')).replace(/\s+/g, ' ').trim(); }
function decode(s) { return String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim(); }
