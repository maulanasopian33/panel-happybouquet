<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useOrderChannel } from '@/composables/useOrderChannel';
import { useToast } from '@/composables/useToast';
import type { OrderChannel, OrderChannelInput } from '@/types/orderChannel';
import {
  Plus,
  Pencil,
  Trash2,
  Link,
  ToggleLeft,
  ToggleRight,
  ShoppingBag,
  Globe,
  X,
  Save,
  CheckCircle2,
  Search
} from 'lucide-vue-next';

const { channels, loading, fetchChannels, createChannel, updateChannel, deleteChannel } = useOrderChannel();
const toast = useToast();

// Modal State
const showModal = ref(false);
const isEditing = ref(false);
const editingId = ref<number | null>(null);
const searchQuery = ref('');
const saving = ref(false);
const deletingId = ref<number | null>(null);
const togglingId = ref<number | null>(null);

const form = ref<OrderChannelInput>({
  name: '',
  icon_url: '',
  is_active: true,
});

onMounted(() => fetchChannels());

const filteredChannels = computed(() => {
  if (!searchQuery.value) return channels.value;
  const q = searchQuery.value.toLowerCase();
  return channels.value.filter(c => c.name.toLowerCase().includes(q));
});

// Icon suggestions
const iconSuggestions = [
  { label: 'WhatsApp', emoji: '💬', url: '' },
  { label: 'Shopee', emoji: '🛒', url: '' },
  { label: 'Tokopedia', emoji: '🛍️', url: '' },
  { label: 'Instagram', emoji: '📸', url: '' },
  { label: 'Website', emoji: '🌐', url: '' },
  { label: 'Offline', emoji: '🏪', url: '' },
];

const openCreate = () => {
  isEditing.value = false;
  editingId.value = null;
  form.value = { name: '', icon_url: '', is_active: true };
  showModal.value = true;
};

const openEdit = (channel: OrderChannel) => {
  isEditing.value = true;
  editingId.value = channel.id;
  form.value = {
    name: channel.name,
    icon_url: channel.icon_url || '',
    is_active: channel.is_active,
  };
  showModal.value = true;
};

const closeModal = () => {
  showModal.value = false;
  isEditing.value = false;
  editingId.value = null;
};

const handleSave = async () => {
  if (!form.value.name.trim()) return;
  saving.value = true;
  try {
    if (isEditing.value && editingId.value !== null) {
      await updateChannel(editingId.value, form.value);
      toast.success('Platform berhasil diperbarui');
    } else {
      await createChannel(form.value);
      toast.success('Platform baru berhasil ditambahkan');
    }
    closeModal();
  } catch (err: any) {
    toast.error(err.message || 'Terjadi kesalahan');
  } finally {
    saving.value = false;
  }
};

const handleToggleActive = async (channel: OrderChannel) => {
  togglingId.value = channel.id;
  try {
    await updateChannel(channel.id, { is_active: !channel.is_active });
    toast.success(`Platform ${!channel.is_active ? 'diaktifkan' : 'dinonaktifkan'}`);
  } catch (err: any) {
    toast.error(err.message || 'Gagal mengubah status');
  } finally {
    togglingId.value = null;
  }
};

const handleDelete = async (channel: OrderChannel) => {
  if (!confirm(`Hapus platform "${channel.name}"? Tindakan ini tidak dapat dibatalkan.`)) return;
  deletingId.value = channel.id;
  try {
    await deleteChannel(channel.id);
    toast.success('Platform berhasil dihapus');
  } catch (err: any) {
    toast.error(err.message || 'Gagal menghapus');
  } finally {
    deletingId.value = null;
  }
};

const applyIconSuggestion = (suggestion: { label: string; emoji: string }) => {
  form.value.name = form.value.name || suggestion.label;
  form.value.icon_url = suggestion.emoji;
};

const getChannelIcon = (channel: OrderChannel) => {
  return channel.icon_url || '📦';
};
</script>

<template>
  <div class="space-y-6 pb-20 animate-fade-in">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-3xl font-heading font-bold text-slate-900 tracking-tight">Platform Pemesanan</h1>
        <p class="text-sm font-medium text-slate-500 mt-1">Kelola saluran order produk Anda (WhatsApp, Shopee, dll).</p>
      </div>
      <button
        @click="openCreate"
        :disabled="loading"
        id="btn-create-channel"
        class="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-rose-500 to-rose-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-rose-500/25 transition-all focus:outline-none active:scale-95 border border-rose-400/30 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus class="w-5 h-5 mr-2" />
        Tambah Platform
      </button>
    </div>

    <!-- Search -->
    <div class="glass p-4 rounded-2xl">
      <div class="relative">
        <Search class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari platform pemesanan..."
          class="w-full pl-11 pr-4 py-2.5 bg-white/50 border border-slate-200/60 text-slate-900 placeholder-slate-400 rounded-xl focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-300 transition-all font-medium"
        >
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="py-20 flex flex-col items-center justify-center">
      <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-rose-500 mb-4"></div>
      <p class="text-slate-500 font-medium animate-pulse">Memuat platform...</p>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="filteredChannels.length === 0"
      class="text-center py-20 glass rounded-3xl border border-dashed border-slate-300"
    >
      <div class="w-20 h-20 bg-gradient-to-br from-rose-50 to-pink-50 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-rose-100/50">
        <ShoppingBag class="w-10 h-10 text-rose-300" />
      </div>
      <h3 class="text-xl font-heading font-bold text-slate-900">Belum ada platform</h3>
      <p class="text-slate-500 mt-2 font-medium text-sm">Tambahkan platform pertama Anda, seperti WhatsApp atau Shopee.</p>
      <button
        @click="openCreate"
        class="mt-6 inline-flex items-center px-6 py-3 border border-rose-400/30 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-rose-500 to-rose-600 hover:shadow-lg transition-all active:scale-95"
      >
        <Plus class="w-5 h-5 mr-2" />
        Tambah Platform
      </button>
    </div>

    <!-- Channel Grid -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <div
        v-for="channel in filteredChannels"
        :key="channel.id"
        class="glass rounded-2xl border border-white/40 p-5 flex flex-col gap-4 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-300 group"
        :class="!channel.is_active ? 'opacity-60' : ''"
      >
        <!-- Icon & Name -->
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-200/60 flex items-center justify-center text-2xl shadow-sm flex-shrink-0">
            {{ getChannelIcon(channel) }}
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="font-heading font-bold text-slate-900 truncate group-hover:text-rose-600 transition-colors">{{ channel.name }}</h3>
            <div class="flex items-center gap-1.5 mt-0.5">
              <div class="w-1.5 h-1.5 rounded-full" :class="channel.is_active ? 'bg-emerald-500' : 'bg-slate-400'"></div>
              <span class="text-xs font-medium" :class="channel.is_active ? 'text-emerald-600' : 'text-slate-400'">
                {{ channel.is_active ? 'Aktif' : 'Nonaktif' }}
              </span>
            </div>
          </div>
        </div>

        <!-- ID Badge -->
        <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200/60 px-3 py-1.5 rounded-lg">
          <Globe class="w-3.5 h-3.5 text-slate-400" />
          <span class="text-xs font-mono font-medium text-slate-500">ID: {{ channel.id }}</span>
        </div>

        <!-- Actions -->
        <div class="flex items-center gap-2 pt-2 border-t border-slate-200/50">
          <!-- Toggle -->
          <button
            @click="handleToggleActive(channel)"
            :disabled="togglingId === channel.id || deletingId === channel.id"
            :title="channel.is_active ? 'Nonaktifkan' : 'Aktifkan'"
            class="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            :class="channel.is_active
              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'"
          >
            <div v-if="togglingId === channel.id" class="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full"></div>
            <component v-else :is="channel.is_active ? ToggleRight : ToggleLeft" class="w-4 h-4" />
            {{ togglingId === channel.id ? '...' : (channel.is_active ? 'Aktif' : 'Nonaktif') }}
          </button>
          <!-- Edit -->
          <button
            @click="openEdit(channel)"
            :disabled="deletingId === channel.id"
            title="Edit"
            class="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-200 transition-all focus:outline-none disabled:opacity-50"
          >
            <Pencil class="w-4 h-4" />
          </button>
          <!-- Delete -->
          <button
            @click="handleDelete(channel)"
            :disabled="deletingId === channel.id || togglingId === channel.id"
            title="Hapus"
            class="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-all focus:outline-none disabled:opacity-50 flex items-center justify-center"
          >
            <div v-if="deletingId === channel.id" class="animate-spin w-4 h-4 border-2 border-rose-500 border-t-transparent rounded-full"></div>
            <Trash2 v-else class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <!-- Stats Footer -->
    <div v-if="!loading && channels.length > 0" class="glass rounded-2xl p-4 flex flex-wrap gap-6 text-sm">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-slate-400"></div>
        <span class="text-slate-500 font-medium">Total: <strong class="text-slate-800">{{ channels.length }}</strong></span>
      </div>
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-emerald-500"></div>
        <span class="text-slate-500 font-medium">Aktif: <strong class="text-emerald-700">{{ channels.filter(c => c.is_active).length }}</strong></span>
      </div>
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-slate-300"></div>
        <span class="text-slate-500 font-medium">Nonaktif: <strong class="text-slate-600">{{ channels.filter(c => !c.is_active).length }}</strong></span>
      </div>
    </div>
  </div>

  <!-- Modal Create/Edit -->
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="showModal" class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" @click="closeModal"></div>

        <!-- Modal Card -->
        <div class="relative bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-md max-h-[90vh] overflow-y-auto animate-slide-up">
          <!-- Modal Header -->
          <div class="flex items-center justify-between p-6 border-b border-slate-100">
            <div>
              <h2 class="text-lg font-heading font-bold text-slate-900">
                {{ isEditing ? 'Edit Platform' : 'Tambah Platform Baru' }}
              </h2>
              <p class="text-sm text-slate-500 mt-0.5">
                {{ isEditing ? 'Perbarui informasi platform pemesanan.' : 'Daftarkan saluran order baru.' }}
              </p>
            </div>
            <button @click="closeModal" class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all focus:outline-none">
              <X class="w-5 h-5" />
            </button>
          </div>

          <!-- Modal Body -->
          <div class="p-6 space-y-5">
            <!-- Quick Select -->
            <div v-if="!isEditing">
              <label class="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Pilih Cepat</label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="s in iconSuggestions"
                  :key="s.label"
                  @click="applyIconSuggestion(s)"
                  class="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-700 transition-all"
                >
                  <span>{{ s.emoji }}</span>
                  <span>{{ s.label }}</span>
                </button>
              </div>
            </div>

            <!-- Name -->
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">Nama Platform <span class="text-rose-500">*</span></label>
              <input
                v-model="form.name"
                id="channel-name"
                type="text"
                placeholder="contoh: WhatsApp, Shopee, Website"
                class="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 transition-all font-medium text-slate-900 placeholder-slate-400"
              >
            </div>

            <!-- Icon -->
            <div>
              <label class="block text-sm font-bold text-slate-700 mb-1.5">Ikon (Emoji atau URL)</label>
              <div class="flex gap-3 items-center">
                <div class="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-2xl flex-shrink-0">
                  {{ form.icon_url || '📦' }}
                </div>
                <input
                  v-model="form.icon_url"
                  id="channel-icon"
                  type="text"
                  placeholder="contoh: 💬 atau https://..."
                  class="flex-1 px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-rose-500/10 focus:border-rose-400 transition-all font-medium text-slate-900 placeholder-slate-400"
                >
              </div>
              <p class="text-xs text-slate-400 mt-1.5 font-medium">Masukkan emoji langsung (💬) atau URL gambar.</p>
            </div>

            <!-- Status -->
            <div class="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <p class="font-bold text-slate-900 text-sm">Status Platform</p>
                <p class="text-xs text-slate-500 mt-0.5">Platform nonaktif tidak muncul di pilihan produk.</p>
              </div>
              <button
                @click="form.is_active = !form.is_active"
                class="relative w-12 h-6 rounded-full transition-all duration-200 focus:outline-none"
                :class="form.is_active ? 'bg-emerald-500' : 'bg-slate-300'"
              >
                <div
                  class="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-all duration-200"
                  :class="form.is_active ? 'left-6' : 'left-0.5'"
                ></div>
              </button>
            </div>
          </div>

          <!-- Modal Footer -->
          <div class="px-6 pb-6 flex gap-3">
            <button
              @click="closeModal"
              class="flex-1 py-3 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all focus:outline-none"
            >
              Batal
            </button>
            <button
              @click="handleSave"
              :disabled="saving || !form.name.trim()"
              id="btn-save-channel"
              class="flex-1 py-3 bg-gradient-to-r from-rose-500 to-rose-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-rose-500/25 transition-all disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none flex items-center justify-center gap-2"
            >
              <span v-if="saving" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              <Save v-else class="w-4 h-4" />
              {{ saving ? 'Menyimpan...' : (isEditing ? 'Perbarui' : 'Simpan') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.3s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.modal-enter-active .absolute,
.modal-leave-active .absolute {
  transition: opacity 0.2s ease;
}
.modal-enter-from .absolute,
.modal-leave-to .absolute {
  opacity: 0;
}

@keyframes slideUp {
  from { transform: translateY(40px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
.animate-slide-up {
  animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}
</style>
