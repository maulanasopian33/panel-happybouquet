import { mount, flushPromises } from '@vue/test-utils'
import { vi } from 'vitest'
import SiteStatusView from '../src/views/settings/SiteStatusView.vue'
import { apiJson } from '../src/lib/apiFetch'

vi.mock('../src/lib/apiFetch', () => ({ apiJson: vi.fn() }))
const initial = { mode:'open', title:'', message:'', expectedAt:null, revision:0 }
const reply = (data: object) => new Response(JSON.stringify({ status:true, data }))

it('menunggu konfirmasi dan menampilkan peresmian hanya sesudah prapeluncuran disimpan', async () => {
  const api = vi.mocked(apiJson).mockResolvedValueOnce(reply(initial))
  const view = mount(SiteStatusView)
  await flushPromises()
  expect(view.text()).not.toContain('Buka layar gunting pita')
  await view.get('input[value=prelaunch]').setValue()
  await view.get('input[type=datetime-local]').setValue('2027-08-01T12:30')
  await view.get('form').trigger('submit')
  expect(api).toHaveBeenCalledTimes(1)
  api.mockResolvedValueOnce(reply({ ...initial, mode:'prelaunch', revision:1 }))
  await view.get('button[type=button].primary').trigger('click')
  await flushPromises()
  const body = JSON.parse(String(api.mock.calls[1]?.[1]?.body))
  expect(body).toMatchObject({mode:'prelaunch', revision:0, expectedAt:'2027-08-01T05:30:00.000Z'})
  expect(view.text()).toContain('Buka layar gunting pita')
  await view.get('input[value=maintenance]').setValue()
  expect(view.text()).not.toContain('Buka layar gunting pita')
})
