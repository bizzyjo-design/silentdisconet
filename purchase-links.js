/* Shared, cookie-free purchase routing. No analytics SDK, cookies or new service. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (!root || !root.document) return;
  root.BizzyjoLinks = api;
  const doc = root.document;
  function refresh() {
    const language = api.language(root.location.href, doc.documentElement.lang, root.navigator.language);
    const context = api.context(root.location.href, doc.referrer);
    const quick = doc.querySelector('[data-purchase-title]');
    if (quick) quick.textContent = (api.copy[doc.documentElement.lang] || api.copy[language])[0];
    const direct = doc.getElementById('directBuy');
    if (direct) direct.textContent = api.copy[language][1];
    doc.querySelectorAll('a[href]').forEach(a => {
      const next = api.decorate(a.href, root.location.href, language, context);
      if (next !== a.href) a.href = next;
    });
  }
  api.refresh = refresh;
  function ready() {
    refresh();
    if (!/\/buy\/(lettilo|unlatch|donttouch)\/?$/.test(root.location.pathname)) return;
    if (new URL(root.location.href).searchParams.get('manual') === '1') return;
    const device = api.device(root.navigator.userAgent, root.navigator.platform, root.navigator.maxTouchPoints);
    const target = doc.getElementById(device === 'ios' ? 'ios' : device === 'android' ? 'android' : '');
    if (target) root.setTimeout(() => root.location.replace(target.href), 350);
  }
  doc.addEventListener('click', e => { if (e.target.closest('[data-lang]')) refresh(); });
  doc.addEventListener('change', e => { if (e.target.id === 'locale') refresh(); });
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', ready, {once:true});
  else ready();
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  // Only an actual App Store Connect-generated provider token belongs here.
  const APPLE_PROVIDER_TOKEN = '';
  const aliases = {fb:'facebook', ig:'instagram', tt:'tiktok', yt:'youtube'};
  const keys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
  const copy = {
    nl:['Direct naar de winkel · kies je app','Koop LETTILO voor iPhone of Android'],
    en:['Go straight to the store · choose your app','Buy LETTILO for iPhone or Android'],
    de:['Direkt zum Store · wähle deine App','LETTILO für iPhone oder Android kaufen'],
    fr:['Directement à la boutique · choisissez votre jeu','Acheter LETTILO pour iPhone ou Android'],
    es:['Directo a la tienda · elige tu juego','Comprar LETTILO para iPhone o Android'],
    pt:['Direto à loja · escolhe o teu jogo','Comprar LETTILO para iPhone ou Android'],
    sv:['Direkt till butiken · välj ditt spel','Köp LETTILO för iPhone eller Android'],
    no:['Rett til butikken · velg spillet ditt','Kjøp LETTILO for iPhone eller Android'],
    da:['Direkte til butikken · vælg dit spil','Køb LETTILO til iPhone eller Android'],
    fi:['Suoraan kauppaan · valitse pelisi','Osta LETTILO iPhonelle tai Androidille']
  };
  const normalise = v => {const s=String(v||'').toLowerCase().split('-')[0];return s==='nb'||s==='nn'?'no':s;};
  const clean = v => String(v||'').toLowerCase().replace(/[^a-z0-9._-]/g,'').slice(0,80);
  function language(url, rendered, browser) {
    const page=new URL(url);
    // Fixed-language information pages follow their actual rendered language.
    if (/\/silentdisconet\/(discover\/|press\/?$)/.test(page.pathname)) {
      const fixed=normalise(rendered);
      return copy[fixed]?fixed:'en';
    }
    const requested=normalise(page.searchParams.get('lang'));
    if (copy[requested]) return requested;
    const shown=normalise(rendered), detected=normalise(browser);
    if (shown==='en' && ['pt','sv','no','da','fi'].includes(detected)) return detected;
    return copy[shown]?shown:copy[detected]?detected:'en';
  }
  function context(url, referrer) {
    const u=new URL(url),q=u.searchParams,out={};
    keys.forEach(k=>{if(clean(q.get(k)))out[k]=clean(q.get(k));});
    if(!out.utm_source && aliases[q.get('s')])out.utm_source=aliases[q.get('s')];
    if(!out.utm_campaign && clean(q.get('c')))out.utm_campaign=clean(q.get('c'));
    if(!out.utm_source && referrer) {
      let host='';try{host=new URL(referrer).hostname;}catch{}
      if(/(^|\.)facebook\.com$/.test(host)||host==='fb.watch')out.utm_source='facebook';
      else if(/(^|\.)instagram\.com$/.test(host))out.utm_source='instagram';
      else if(/(^|\.)tiktok\.com$/.test(host))out.utm_source='tiktok';
      else if(/(^|\.)youtube\.com$/.test(host)||host==='youtu.be')out.utm_source='youtube';
    }
    out.utm_source ||= 'bizzyjo_web';
    out.utm_medium ||= q.get('s') && !q.get('c') ? 'profile' : 'organic';
    return out;
  }
  function decorate(href, base, lang, ctx) {
    const u=new URL(href,base),here=new URL(base);
    if(u.origin===here.origin && u.pathname===here.pathname && u.hash && u.search===here.search)return href;
    const match=u.pathname.match(/\/buy\/(lettilo|unlatch|donttouch)\/?$/);
    const info=/\/silentdisconet\/(discover\/|press\/?$)/.test(u.pathname);
    const internal=u.origin===here.origin && (match || info || /\/silentdisconet\/(apps|lettilo)\/?$/.test(u.pathname));
    if(internal) {
      // A language-specific information link keeps its destination path.
      if(!info)u.searchParams.set('lang',match && match[1]!=='lettilo' && !['nl','en','de','fr','es'].includes(lang) ? 'en' : lang);
      keys.forEach(k=>{if(ctx[k])u.searchParams.set(k,ctx[k]);});
      u.searchParams.delete('s');u.searchParams.delete('c');
      return u.href;
    }
    const apple=u.hostname==='apps.apple.com', google=u.hostname==='play.google.com';
    if(!apple && !google)return href;
    const ids={com_bizzyjo_lettilo:'lettilo',com_bizzyjo_unlatch:'unlatch',com_bizzyjo_donttouch:'donttouch'};
    const app=google?ids[(u.searchParams.get('id')||'').replaceAll('.','_')]:/6823662830/.test(u.pathname)?'lettilo':/6822027243/.test(u.pathname)?'unlatch':/6811052344/.test(u.pathname)?'donttouch':null;
    if(!app)return href;
    const tracking={...ctx,utm_campaign:ctx.utm_campaign||app+'_organic',utm_content:ctx.utm_content||app+'_'+lang};
    if(google) {
      u.searchParams.set('hl',lang==='no'?'nb':lang);
      keys.forEach(k=>{if(tracking[k])u.searchParams.set(k,tracking[k]);});
      u.searchParams.set('referrer',new URLSearchParams(tracking).toString());
    } else {
      u.searchParams.set('mt','8');
      const provider=u.searchParams.get('pt')||APPLE_PROVIDER_TOKEN;
      if(provider) {
        u.searchParams.set('pt',provider);
        u.searchParams.set('ct',[tracking.utm_source,tracking.utm_campaign,lang].join('_').slice(0,30));
      }
    }
    return u.href;
  }
  function device(ua,platform,touches) {
    return /iPad|iPhone|iPod/.test(ua)||(platform==='MacIntel'&&touches>1)?'ios':/Android/i.test(ua)?'android':'desktop';
  }
  return {copy,language,context,decorate,device};
});
