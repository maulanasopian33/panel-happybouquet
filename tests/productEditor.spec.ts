import {describe,it,expect} from 'vitest'
import {editForm,productChanges,initialSize,stockTotal} from '../src/lib/productEditor'
import type {Product} from '../src/types/product'
const product={id:3,name:'Buket merah',revision:2,stock:17,price:40000,seo:{title:'Buket cantik'},
  orderChannels:[{id:1}],costTemplates:[{amount:4200,cost_type:'overhead'}]} as Product
describe('Editor produk',()=>{
  it('tidak mengisi contoh atau menerbitkan otomatis',()=>{
    expect(editForm()).toMatchObject({price:null,stock:0,is_active:false,photos:[]})
  })
  it('mengirim perubahan SEO tanpa mengirim stok atau biaya',()=>{
    const f=editForm(product)
    f.seo.title=''
    expect(productChanges(f,editForm(product),product)).toEqual({revision:2,seo:null})
  })
  it('membedakan pengosongan dari isian yang tidak diubah',()=>{
    const f=editForm(product)
    f.stock=0
    f.channelEntries=[]
    expect(productChanges(f,editForm(product),product)).toEqual({stock:0,expected_stock:17,revision:2,channelEntries:[]})
  })
  it('memilih ukuran tersedia dan menyertakan stok pembanding',()=>{
    const f=editForm(product)
    f.variants.individual=true
    f.variants.sizes=[{name:'M',priceModifier:0,stock:0},{name:'L',priceModifier:10000,stock:3}]
    expect(initialSize(f)?.name).toBe('L')
    expect(stockTotal(f)).toBe(3)
    expect(productChanges(f,editForm(product),product)).toMatchObject({expected_stock:17,stock:3})
    const old=editForm({...product,stock:3,variants:{kind:'package',individual:true,sizes:[{id:'m',name:'M',stock:3}]}})
    expect(productChanges(f,old,product)).toMatchObject({expected_stock:3,expected_sizes:{m:3},variants:{kind:null}})
  })
})
