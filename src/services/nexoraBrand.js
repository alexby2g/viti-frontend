export const NEXORA_NAME='Nexora Studio'
export const NEXORA_HEADLINE=NEXORA_NAME
export const NEXORA_TAGLINE='Video, fotografía y diseño con una mirada propia.'
export const NEXORA_LOGO='/nexora-logo.svg'
export const NEXORA_MARK='/nexora-favicon.svg'
export const NEXORA_SEO='Nexora Studio | Producción audiovisual y creatividad'
export const NEXORA_DESCRIPTION='Nexora Studio: producción audiovisual, fotografía, edición y diseño creativo.'
export const isNexora=value=>typeof value==='string'&&value.trim().toLowerCase()==='nexora studio'
// Hide the retired slogan even if it is still stored in legacy settings.
export function nexoraHeadline(value){
  if(typeof value!=='string'||!value.trim())return NEXORA_HEADLINE
  const key=value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.!¡¿?]+$/g,'').trim()
  if(['creatividad sin limites','historias que merecen ser vistas','no solo capturamos momentos. creamos sensaciones'].includes(key))return NEXORA_HEADLINE
  return value
}
export function publicBrandSettings(data={}){
  const current=isNexora(data.brand)
  if(current)return {...data,brand:NEXORA_NAME,headline:nexoraHeadline(data.headline),seo_title:NEXORA_SEO}
  return {...data,brand:NEXORA_NAME,headline:NEXORA_HEADLINE,tagline:NEXORA_TAGLINE,primary:'#FF7800',secondary:'#FFB800',background:'#101014',logo_url:null,seo_title:NEXORA_SEO,seo_description:NEXORA_DESCRIPTION}
}
export function nexoraDraft(data={}){
  return {...data,brand:NEXORA_NAME,headline:NEXORA_HEADLINE,tagline:NEXORA_TAGLINE,primary:'#FF7800',secondary:'#FFB800',background:'#101014',seo_title:NEXORA_SEO,seo_description:NEXORA_DESCRIPTION,logo_id:null,watermark:false}
}
