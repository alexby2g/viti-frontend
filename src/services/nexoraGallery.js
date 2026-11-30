// Presentation helpers for the public catalog only; never load additional media here.
export function gallerySpotlight(items,{kind='',search='',page=1}={},resolveUrl){
 if(kind||String(search??'').trim()||page!==1||!Array.isArray(items)||typeof resolveUrl!=='function')return null
 for(const item of items){
  if(!item||!['photo','video'].includes(item.kind)||!resolveUrl(item.url))continue
  const cover=resolveUrl(item.kind==='video'?item.poster_url:item.url)
  if(cover)return {item,cover}
 }
 return null
}
export function galleryViewMode(value){return ['cinema','grid','list'].includes(value)?value:'cinema'}
