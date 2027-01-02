import type { Product, ProductInput } from '@/types/product'
import type { ProductChannelEntry } from '@/types/orderChannel'

export type Size = { id?:string; name:string; priceModifier:number; stems?:string; diameter?:string; sku?:string; stock?:number; photo_url?:string }
export type Wrapping = { id?:string; name:string; color:string }
export type Addon = { id?:string; name:string; price:number; active?:boolean }
export type Pair = { label:string; value:string }
export type Care = { step:number; title:string; description:string }
export type Cost = { id?:number; name:string; cost_type:'material'|'labor'|'overhead'; amount:number; material_id?:number|null; quantity?:number|null }
export const emptySeo = () => ({ title:'', description:'', og_title:'', og_description:'', og_image:'', image_alt:'', index_policy:'', canonical_path:'' })
export type ProductSeo = ReturnType<typeof emptySeo>
export const money = (n:number) => 'Rp' + Number(n||0).toLocaleString('id-ID')
export const slugify = (name:string) => {
  const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
  return /^\d+$/.test(slug) ? 'buket-'+slug : slug
}
function stored(value:any) {
  if (!value) return {}
  const object=typeof value==='string' ? JSON.parse(value) : value
  if (!object || typeof object!=='object') throw new Error('Data produk lama perlu diperiksa sebelum diedit.')
  return object
}

export function editForm(p?:Product) {
  const v=stored(p?.variants),s=stored(p?.specifications)
  const photos=[...new Set([p?.photo_url,...(p?.gallery_urls ? stored(p.gallery_urls) : [])].filter(Boolean))] as string[]
  const seo=emptySeo()
  for (const key of Object.keys(seo) as (keyof ProductSeo)[]) seo[key]=p?.seo?.[key] || ''
  return {
    name:p?.name || '', slug:p?.slug || '', sku:p?.sku || '', description:p?.description || '',
    price:p ? Number(p.price) : null as number|null, stock:p?.stock ?? 0, type:p?.type || 'ready',
    category_id:p?.category_id ?? null as number|null, preorder_duration:p?.preorder_duration ?? 1,
    is_active:!!p?.is_active, photos, image_alts:{...p?.image_alts} as Record<string,string>,
    variants:{
      kind:String(v.kind || ''),individual:!!v.individual,
      sizes:(v.sizes || []).map((o:Size & {label?:string})=>({...o,name:o.name || o.label || '',priceModifier:Number(o.priceModifier||0)})) as Size[],
      wrappings:(v.wrappings || []) as Wrapping[],
      addons:(v.addons || []).map((a:Addon)=>({...a,active:a.active!==false})) as Addon[],
    },
    specifications:{
      composition:(s.composition || []) as Pair[], dimensions:(s.dimensions || []) as Pair[],
      careInstructions:(s.careInstructions || []) as Care[],
    },
    channelEntries:(p?.orderChannels || []).map(c=>({channel_id:c.id,store_url:(c as any).ProductOrderChannel?.store_url||''})) as ProductChannelEntry[],
    costTemplates:(p?.costTemplates || []).map(c=>({id:c.id,name:c.name,cost_type:c.cost_type,amount:Number(c.amount),
      material_id:c.material_id??null,quantity:c.quantity??null})) as Cost[],
    seo, gbp_post:false,gbp_location:p?.gbp_location || '',
  }
}
export type ProductForm = ReturnType<typeof editForm>
export const stockTotal=(f:ProductForm)=>f.variants.individual
  ? f.variants.sizes.reduce((total,s)=>total+Number(s.stock||0),0) : Number(f.stock)
export const initialSize=(f:ProductForm)=>f.variants.sizes.find(s=>!f.variants.individual||Number(s.stock)>0) || f.variants.sizes[0]
export const dirty=(a:unknown,b:unknown)=>JSON.stringify(a)!==JSON.stringify(b)
export function productChanges(f:ProductForm, before:ProductForm, product?:Product) {
  const body:Record<string,unknown>={}
  for (const key of ['name','category_id','price','type','description','sku','is_active','channelEntries','costTemplates'] as const) {
    if (!product || dirty(f[key],before[key])) body[key]=f[key]
  }
  if (f.slug && f.slug!==before.slug) body.slug=f.slug
  if (f.type==='preorder' && (!product || f.type!==before.type || f.preorder_duration!==before.preorder_duration)) body.preorder_duration=f.preorder_duration
  if (!product || dirty(f.photos,before.photos) || dirty(f.image_alts,before.image_alts)) {
    body.photo_url=f.photos[0]||null
    body.gallery_urls=f.photos.slice(1)
    body.image_alts=Object.fromEntries(f.photos.map(url=>[url,f.image_alts[url] || '']))
  }
  if (product) body.revision=product.revision
  if (!product || f.stock!==before.stock || dirty(f.variants,before.variants)) {
    if (!product || f.stock!==before.stock || before.variants.individual!==f.variants.individual) body.stock=stockTotal(f)
    if (product && ('stock' in body || before.variants.individual || f.variants.individual)) body.expected_stock=before.stock
    if (product && before.variants.individual) {
      body.expected_sizes=Object.fromEntries(before.variants.sizes.map(s=>[s.id,s.stock]))
    }
    if (!product || dirty(f.variants,before.variants)) body.variants={...f.variants,kind:f.variants.kind || null}
  }
  if (!product || dirty(f.specifications,before.specifications)) body.specifications={
    ...f.specifications,careInstructions:f.specifications.careInstructions.map((v,i)=>({...v,step:i+1})),
  }
  if (!product || dirty(f.seo,before.seo)) body.seo=Object.values(f.seo).some(Boolean) ? f.seo : null
  if (f.gbp_post && f.is_active) Object.assign(body,{gbp_post:true,gbp_location:f.gbp_location})
  return body
}
export function simpleInput(input:Partial<ProductInput>) {
  const {sellingPrice,categoryId,status,...fields}=input
  return {...fields,price:sellingPrice,category_id:categoryId,is_active:status===undefined?undefined:status==='active'}
}
