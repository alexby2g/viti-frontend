export const NEXORA_NAME='Nexora Studio'
export const NEXORA_HEADLINE='Creatividad sin límites.'
export const NEXORA_TAGLINE='Video, fotografía y diseño con una mirada propia.'
export const NEXORA_LOGO='/nexora-logo.svg'
export const NEXORA_MARK='/nexora-favicon.svg'
export const NEXORA_SEO='Nexora Studio | Producción audiovisual y creatividad'
export const NEXORA_DESCRIPTION='Nexora Studio: producción audiovisual, fotografía, edición y diseño creativo.'
export const isNexora=value=>typeof value==='string'&&value.trim().toLowerCase()==='nexora studio'
export function publicBrandSettings(data={}){
  const current=isNexora(data.brand)
  if(current)return {...data,brand:NEXORA_NAME}
  return {...data,brand:NEXORA_NAME,headline:NEXORA_HEADLINE,tagline:NEXORA_TAGLINE,primary:'#FF7800',secondary:'#FFB800',background:'#101014',logo_url:null,seo_title:NEXORA_SEO,seo_description:NEXORA_DESCRIPTION}
}
export function nexoraDraft(data={}){
  return {...data,brand:NEXORA_NAME,headline:NEXORA_HEADLINE,tagline:NEXORA_TAGLINE,primary:'#FF7800',secondary:'#FFB800',background:'#101014',seo_title:NEXORA_SEO,seo_description:NEXORA_DESCRIPTION,logo_id:null,watermark:false}
}
