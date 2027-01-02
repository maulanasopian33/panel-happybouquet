<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ArrowDown, ArrowUp, ChevronDown, Eye, Pencil, Plus, Trash2 } from 'lucide-vue-next'
import { moveItem, type PolicySection } from '@/lib/storeContent'

const props = defineProps<{ title: string; hint: string; faq: boolean; example: PolicySection[] }>()
const items = defineModel<PolicySection[]>({ required: true })
const date = defineModel<string>('date')
const root = ref<HTMLElement>()
const preview = ref(false)
const opened = ref(0)
const removing = ref(-1)
const confirmExample = ref(false)

function loadExample() {
    items.value = props.example.map(row => ({ ...row }))
    message.value = ''
    confirmExample.value = false
    opened.value = 0
    removing.value = -1
    preview.value = true
}
const message = ref('')
const limit = computed(() => props.faq ? 50 : 30)
const titleLimit = computed(() => props.faq ? 300 : 200)
const bodyLimit = computed(() => props.faq ? 4000 : 10000)
const unit = computed(() => props.faq ? 'pertanyaan' : 'bagian')

async function edit(index: number, field = 'input') {
    preview.value = false
    removing.value = -1
    opened.value = index
    await nextTick()
    const target = root.value?.querySelector<HTMLElement>(`#section-${index} ${field}`)
    target?.focus()
    target?.scrollIntoView?.({ block: 'center' })
}

function add() {
    const index = items.value.length
    items.value = [...items.value, { title: '', content: '' }]
    edit(index)
}
function move(index: number, direction: -1 | 1) {
    items.value = moveItem(items.value, index, direction)
    edit(index + direction, '.toggle')
}
async function remove(index: number) {
    items.value = items.value.filter((_, position) => position !== index)
    removing.value = -1
    message.value = ''
    await nextTick()
    if (items.value.length) await edit(Math.min(index, items.value.length - 1), '.toggle')
    else root.value?.querySelector<HTMLButtonElement>('.add')?.focus()
}

function validate() {
    message.value = ''
    confirmExample.value = false
    if (items.value.length > limit.value) message.value = `Maksimal ${limit.value} ${unit.value}.`
    for (const [i, { title, content }] of items.value.entries()) {
        if ((props.faq && !title.trim()) || title.length > titleLimit.value) {
            message.value = `Periksa ${props.faq ? 'pertanyaan' : 'judul'} nomor ${i + 1}. Maksimal ${titleLimit.value} karakter.`
            edit(i)
            return false
        }
        if (!content.trim() || content.length > bodyLimit.value) {
            message.value = `Lengkapi ${props.faq ? 'jawaban' : 'isi bagian'} nomor ${i + 1}. Maksimal ${bodyLimit.value} karakter.`
            edit(i, 'textarea')
            return false
        }
    }
    const data = JSON.stringify(props.faq ? items.value.map(row => ({ q: row.title, a: row.content })) : items.value)
    if (new TextEncoder().encode(data).length > 65535 || (props.faq && data.length > 50000)) {
        message.value = 'Halaman terlalu panjang. Ringkas beberapa bagian lalu simpan lagi.'
    }
    return !message.value
}
defineExpose({ validate })
</script>

<template>
    <section ref="root" class="editor space-y-4 text-slate-900 dark:text-slate-100" :aria-label="title" @input="message = ''">
        <div class="card flex flex-wrap items-start justify-between gap-4 p-5">
            <div class="min-w-0 flex-1 basis-56">
                <h2 class="text-base font-bold">{{ preview ? 'Pratinjau konten' : 'Isi halaman' }}</h2>
                <p class="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{{ hint }}</p>
            </div>
            <button type="button" class="action" :aria-pressed="preview" @click="preview = !preview; removing = -1; confirmExample = false">
                <component :is="preview ? Pencil : Eye" aria-hidden="true" />
                {{ preview ? 'Lanjutkan edit' : 'Pratinjau' }}
            </button>
            <label v-if="!faq && !preview" class="w-full text-sm font-semibold">
                Berlaku sejak <span class="font-normal">(opsional)</span>
                <span class="mt-2 block max-w-xs"><input v-model="date" type="date" /></span>
            </label>
            <div v-if="!preview && example.length" class="w-full text-sm">
                <button v-if="!confirmExample" type="button" class="min-h-11 font-semibold underline underline-offset-4"
                    @click="confirmExample = true">Gunakan contoh</button>
                <div v-else class="space-y-3 rounded-xl bg-amber-50 p-4 text-amber-950 dark:bg-surface-900 dark:text-primary-100">
                    <p>Ganti isi draf ini dengan contoh? Periksa dan sesuaikan contoh dengan kebijakan toko sebelum menyimpan.</p>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" class="action" @click="confirmExample = false">Batal</button>
                        <button type="button" class="action" @click="loadExample">Muat ke draf</button>
                    </div>
                </div>
            </div>
            <p v-if="preview && date" class="w-full text-sm">Berlaku sejak {{ date }}</p>
        </div>
        <p v-if="message" role="alert" :class="{ 'sr-only': !preview && opened >= 0 }" class="rounded-xl bg-red-50 p-4 text-sm font-medium text-red-900">{{ message }}</p>
        <p v-if="!items.length" class="card p-6 text-center text-sm" role="status">
            Belum ada {{ unit }}. Jika disimpan, halaman ini akan mengarahkan pelanggan untuk menghubungi toko.
        </p>
        <template v-if="preview">
            <details v-for="(item, i) in items" :key="i" :open="i === 0" class="card p-4">
                <summary class="cursor-pointer font-bold">{{ item.title.trim() || 'Bagian ' + (i + 1) }}</summary>
                <p class="mt-3 whitespace-pre-line leading-7">{{ item.content || 'Isi belum ditulis.' }}</p>
            </details>
        </template>
        <template v-else>
            <div class="flex items-center justify-between gap-2">
                <p class="text-sm font-semibold">{{ items.length }} dari {{ limit }} {{ unit }}</p>
                <button type="button" class="action add" :disabled="items.length >= limit" @click="add">
                    <Plus aria-hidden="true" /> Tambah {{ unit }}
                </button>
            </div>
            <article v-for="(item, i) in items" :id="'section-' + i" :key="i" class="card">
                <h3>
                    <button type="button" class="toggle flex w-full items-center gap-3 p-4 text-left font-semibold"
                        :aria-expanded="opened === i" :aria-controls="'fields-' + i"
                        @click="opened = opened === i ? -1 : i; removing = -1">
                        <span class="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-100 text-sm text-primary-950">{{ i + 1 }}</span>
                        <span class="min-w-0 flex-1">{{ item.title.trim() || (faq ? 'Pertanyaan baru' : 'Bagian ' + (i + 1)) }}</span>
                        <ChevronDown :class="{ 'rotate-180': opened === i }" aria-hidden="true" />
                    </button>
                </h3>
                <div v-show="opened === i" :id="'fields-' + i" class="space-y-4 px-4 pb-4 text-sm">
                    <label class="block font-semibold">
                        {{ faq ? 'Pertanyaan' : 'Judul bagian (opsional)' }}
                        <input v-model="item.title" class="mt-2" :required="faq" :maxlength="titleLimit"
                            :placeholder="faq ? 'Contoh: Bagaimana cara memesan?' : 'Judul singkat agar mudah dicari'" />
                    </label>
                    <label class="block font-semibold">
                        {{ faq ? 'Jawaban' : 'Isi bagian' }}
                        <textarea v-model="item.content" class="mt-2" required rows="5" :maxlength="bodyLimit"
                            placeholder="Tulis penjelasan di sini. Gunakan baris baru untuk memisahkan paragraf." />
                        <span class="block text-right text-xs font-normal">{{ item.content.length }} / {{ bodyLimit }} karakter</span>
                    </label>
                    <p v-if="message" class="text-red-800 dark:text-red-200">{{ message }}</p>
                    <div v-if="removing === i" class="flex flex-wrap items-center gap-2">
                        <span>Hapus {{ unit }} ini?</span>
                        <button type="button" class="action" @click="removing = -1">Batal</button>
                        <button type="button" class="action danger" @click="remove(i)">Ya, hapus</button>
                    </div>
                    <div v-else class="flex flex-wrap gap-2">
                        <button type="button" class="action" :disabled="!i" @click="move(i, -1)"><ArrowUp aria-hidden="true" /> Naik</button>
                        <button type="button" class="action" :disabled="i === items.length - 1" @click="move(i, 1)"><ArrowDown aria-hidden="true" /> Turun</button>
                        <button type="button" class="action danger ml-auto" @click="removing = i"><Trash2 aria-hidden="true" /> Hapus</button>
                    </div>
                </div>
            </article>
        </template>
    </section>
</template>

<style scoped>
.editor { overflow-wrap: anywhere; }
.card { border: 1px solid #e2e8f0; border-radius: 1rem; background: white; }
.action { display: inline-flex; align-items: center; justify-content: center; gap: .375rem; min-height: 44px; padding: .5rem .75rem; font-size: .875rem; font-weight: 600; border: 1px solid #cbd5e1; border-radius: .75rem; }
.action:disabled { opacity: .45; cursor: not-allowed; }
.action:hover:not(:disabled) { background: #85600e12; border-color: currentColor; }
.danger { color: #b91c1c; }
svg { width: 1.125rem; height: 1.125rem; flex: none; }
button:focus-visible, summary:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.dark .card { background: #2b2a26; border-color: rgb(255 255 255 / 16%); }
.dark .danger { color: #fca5a5; }
</style>
