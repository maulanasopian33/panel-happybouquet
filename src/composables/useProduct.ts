import { ref } from 'vue'
import type { Product, ProductInput } from '@/types/product'
import { apiJson } from '@/lib/apiFetch'
import { simpleInput } from '@/lib/productEditor'

export async function productRequest<T>(path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T> {
  const res=await apiJson('/products'+path,{method,body:body===undefined ? undefined : JSON.stringify(body),signal})
  const result=await res.json()
  if (!result.status || res.ok===false) throw Object.assign(new Error(result.message || 'Permintaan produk gagal'),{
    issues:result.error?.issues, status:res.status,
  })
  return result.data
}

export function useProduct() {
  const products=ref<Product[]>([])
  const loading=ref(false)
  const error=ref<string|null>(null)
  async function fetchProducts(){
    loading.value=true
    error.value=null
    try { products.value=await productRequest<Product[]>('') }
    catch(e){error.value=e instanceof Error ? e.message : 'Gagal memuat produk'}
    finally {loading.value=false}
  }
  const addProduct=(input:ProductInput)=>productRequest<Product>('','POST',simpleInput(input))
  const updateProduct=(id:string,changes:Partial<ProductInput>)=>productRequest<Product>('/'+id,'PUT',simpleInput(changes))
  const getCostTemplates=(id:number)=>productRequest<any[]>('/'+id+'/cost-templates')
  const deleteProduct=(id:string|number)=>productRequest('/'+id,'DELETE')
  async function bulkDeleteProducts(ids:(string|number)[]){
    const failures:(string|number)[]=[]
    for(const id of ids) {
      try { await deleteProduct(id) } catch {failures.push(id)}
    }
    return failures
  }
  return {products,loading,error,fetchProducts,addProduct,updateProduct,getCostTemplates,deleteProduct,bulkDeleteProducts}
}
