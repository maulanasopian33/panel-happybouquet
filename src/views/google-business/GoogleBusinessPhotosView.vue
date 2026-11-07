<template>
  <div class="space-y-6 animate-fade-in">
    <PageHeader
      title="Foto Toko"
      subtitle="Kelola foto profil bisnis di Google Maps. Unggah dari Media Library, file, atau URL."
      :breadcrumbs="breadcrumbs"
    />

    <!-- Ringkasan -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="card">
        <div class="card-body py-4 flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center">
            <Images class="w-5 h-5 text-primary-600 dark:text-primary-400" />
          </div>
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Total Foto</p>
            <p class="text-xl font-bold text-slate-900 dark:text-white">{{ formatNumber(summary.total) }}</p>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body py-4 flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
            <User class="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Foto Pemilik</p>
            <p class="text-xl font-bold text-slate-900 dark:text-white">{{ formatNumber(summary.owner) }}</p>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body py-4 flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center">
            <Users class="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Foto Pelanggan</p>
            <p class="text-xl font-bold text-slate-900 dark:text-white">{{ formatNumber(summary.customer) }}</p>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-body py-4 flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center">
            <Eye class="w-5 h-5 text-amber-600 dark:text-amber-400" />
          </div>
          <div>
            <p class="text-xs text-slate-500 dark:text-slate-400">Total Tayangan</p>
            <p class="text-xl font-bold text-slate-900 dark:text-white">{{ formatCompactNumber(summary.totalViews) }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Unggah -->
    <div class="card">
      <div class="card-header flex items-center justify-between gap-3">
        <h3 class="text-lg font-semibold text-slate-900 dark:text-white">Unggah Foto</h3>
        <span class="text-xs text-slate-500 dark:text-slate-400">JPG/PNG/WebP · maks 2 MB</span>
      </div>
      <div class="card-body space-y-5">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label class="label" for="photo-location">Lokasi</label>
            <select id="photo-location" v-model="selectedLocation" class="select" :disabled="loadingLocations">
              <option value="">-- Pilih lokasi --</option>
              <option v-for="loc in locations" :key="loc._v4name" :value="loc._v4name">
                {{ loc.title || loc.name }}
              </option>
            </select>
          </div>
          <div>
            <label class="label" for="photo-category">Kategori</label>
            <select id="photo-category" v-model="category" class="select">
              <option v-for="opt in MEDIA_CATEGORIES" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
          </div>
        </div>

        <div>
          <span class="label">Sumber Foto</span>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="tab in sourceTabs"
              :key="tab.value"
              type="button"
              class="btn btn-sm"
              :class="uploadMode === tab.value ? 'btn-primary' : 'btn-secondary'"
              @click="setUploadMode(tab.value)"
            >
              <component :is="tab.icon" class="w-4 h-4" />
              {{ tab.label }}
            </button>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row items-start gap-4">
          <div class="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0">
            <div class="w-full h-full rounded-xl border border-slate-200/60 dark:border-white/[0.06] bg-slate-50 dark:bg-surface-800 overflow-hidden flex items-center justify-center">
              <img v-if="previewUrl" :src="previewUrl" alt="Pratinjau foto" class="w-full h-full object-cover" />
              <div v-else class="text-center px-2">
                <ImagePlus class="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1" />
                <p class="text-[10px] text-slate-400 dark:text-slate-500">Pratinjau</p>
              </div>
            </div>
            <button
              v-if="previewUrl"
              type="button"
              class="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center shadow-lg transition-colors"
              title="Hapus pilihan"
              aria-label="Hapus pilihan foto"
              @click="clearPhotoSelection"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>

          <div class="flex-1 min-w-0 w-full space-y-3">
            <template v-if="uploadMode === 'media'">
              <button type="button" class="btn btn-secondary" @click="showMediaPicker = true">
                <Images class="w-4 h-4" />
                Pilih dari Media Library
              </button>
              <p v-if="selectedMedia" class="text-sm text-slate-600 dark:text-slate-300 truncate">
                {{ selectedMedia.originalName }} · {{ formatBytes(selectedMedia.size) }}
              </p>
              <p v-else class="text-xs text-slate-500 dark:text-slate-400">
                Foto diambil langsung dari aset Media Library, tanpa perlu URL publik.
              </p>
            </template>

            <template v-else-if="uploadMode === 'file'">
              <input
                ref="fileInput"
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                class="hidden"
                @change="handleFileChange"
              />
              <button type="button" class="btn btn-secondary" @click="fileInput?.click()">
                <Upload class="w-4 h-4" />
                Pilih File
              </button>
              <p v-if="selectedFile" class="text-sm text-slate-600 dark:text-slate-300 truncate">
                {{ selectedFile.name }} · {{ formatBytes(selectedFile.size) }}
              </p>
              <p v-else class="text-xs text-slate-500 dark:text-slate-400">
                File dikirim sebagai bytes ke Google (tanpa hosting URL).
              </p>
            </template>

            <template v-else>
              <input
                v-model="photoUrl"
                type="url"
                class="input"
                placeholder="https://example.com/foto.jpg"
                aria-label="URL foto publik"
              />
              <p class="text-xs text-slate-500 dark:text-slate-400">
                URL harus dapat diakses publik oleh Google. Mode ini tidak memvalidasi ukuran foto.
              </p>
            </template>

            <p v-if="imageDimensions" class="text-xs text-slate-500 dark:text-slate-400">
              Dimensi: {{ imageDimensions.width }} × {{ imageDimensions.height }} px
              <span v-if="loadingPreview"> · memeriksa...</span>
            </p>

            <div>
              <label class="label" for="photo-description">Deskripsi (opsional)</label>
              <textarea
                id="photo-description"
                v-model="description"
                rows="2"
                maxlength="1000"
                class="input"
                :disabled="category === 'COVER'"
                placeholder="Contoh: Buket mawar segar untuk wisuda"
              ></textarea>
              <p v-if="category === 'COVER'" class="mt-1 text-xs text-amber-600 dark:text-amber-400">
                Foto cover tidak mendukung deskripsi.
              </p>
            </div>

            <div v-if="validation.errors.length" class="rounded-xl bg-rose-50 dark:bg-rose-900/20 p-3 text-sm text-rose-700 dark:text-rose-300 space-y-1">
              <p v-for="message in validation.errors" :key="message">• {{ message }}</p>
            </div>
            <div v-if="validation.warnings.length" class="rounded-xl bg-amber-50 dark:bg-amber-900/20 p-3 text-sm text-amber-700 dark:text-amber-300 space-y-1">
              <p v-for="message in validation.warnings" :key="message">• {{ message }}</p>
            </div>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p
            v-if="uploadMsg"
            class="text-sm"
            :class="uploadMsgType === 'error' ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'"
          >
            {{ uploadMsg }}
          </p>
          <span v-else></span>
          <button class="btn-primary" :disabled="!canUpload" @click="handleUpload">
            <Upload class="w-4 h-4" />
            {{ uploading ? 'Mengunggah...' : 'Unggah ke Google' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Galeri -->
    <div class="card">
      <div class="card-header space-y-3">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 class="text-lg font-semibold text-slate-900 dark:text-white">Galeri Foto</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              {{ selectedLocationTitle || 'Pilih lokasi' }}
              <span v-if="fetchedLabel"> · data per {{ fetchedLabel }}</span>
            </p>
          </div>
          <button class="btn btn-secondary btn-sm" :disabled="loading || !selectedLocation" @click="refresh">
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
            Muat Ulang
          </button>
        </div>

        <div class="flex flex-wrap gap-3 items-end">
          <div class="flex-1 min-w-[200px]">
            <SearchInput v-model="filters.q" placeholder="Cari deskripsi atau nama pelanggan..." @input="onSearch" />
          </div>
          <div>
            <select v-model="filters.category" class="select" aria-label="Filter kategori" @change="loadPhotos(1)">
              <option value="">Semua Kategori</option>
              <option v-for="opt in MEDIA_CATEGORIES" :key="opt.value" :value="opt.value">
                {{ opt.label }} ({{ summary.byCategory[opt.value] || 0 }})
              </option>
            </select>
          </div>
          <div>
            <select v-model="filters.source" class="select" aria-label="Filter sumber" @change="loadPhotos(1)">
              <option value="">Semua Sumber</option>
              <option value="owner">Pemilik</option>
              <option value="customer">Pelanggan</option>
            </select>
          </div>
          <div>
            <select v-model="filters.sort" class="select" aria-label="Urutkan" @change="loadPhotos(1)">
              <option v-for="opt in SORT_OPTIONS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
          </div>
          <div>
            <select v-model.number="filters.pageSize" class="select" aria-label="Jumlah per halaman" @change="loadPhotos(1)">
              <option v-for="size in PAGE_SIZES" :key="size" :value="size">{{ size }} / halaman</option>
            </select>
          </div>
          <button v-if="hasFilters" class="btn btn-secondary btn-sm" @click="resetFilters">Reset</button>
        </div>

        <p v-if="truncated" class="text-xs text-amber-600 dark:text-amber-400">
          Sebagian foto tidak dimuat karena melebihi batas 2.500 item. Persempit pencarian atau kelola langsung di Google.
        </p>
      </div>

      <div class="card-body">
        <div v-if="pageError" class="py-10 text-center">
          <AlertTriangle class="w-10 h-10 text-rose-500 mx-auto mb-3" />
          <p class="text-sm text-rose-600 dark:text-rose-400 mb-4">{{ pageError }}</p>
          <button class="btn btn-secondary btn-sm" @click="loadPhotos(pagination.page)">Coba Lagi</button>
        </div>

        <div v-else-if="loading || loadingLocations" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <div v-for="n in 8" :key="n" class="card overflow-hidden animate-pulse">
            <div class="aspect-square bg-slate-200 dark:bg-surface-700"></div>
            <div class="p-3 space-y-2">
              <div class="h-3 w-2/3 rounded bg-slate-200 dark:bg-surface-700"></div>
              <div class="h-3 w-1/2 rounded bg-slate-200 dark:bg-surface-700"></div>
            </div>
          </div>
        </div>

        <EmptyState
          v-else-if="!selectedLocation"
          icon="folder"
          title="Belum ada lokasi"
          description="Hubungkan akun Google Business terlebih dahulu agar foto toko bisa dikelola."
        />

        <EmptyState
          v-else-if="!photos.length"
          icon="folder"
          :title="hasFilters ? 'Tidak ada foto yang cocok' : 'Belum ada foto'"
          :description="hasFilters ? 'Coba ubah kata kunci atau reset filter.' : 'Unggah foto pertama untuk profil bisnis ini.'"
        >
          <button v-if="hasFilters" class="btn btn-secondary btn-sm" @click="resetFilters">Reset Filter</button>
        </EmptyState>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          <article v-for="item in photos" :key="item.name" class="card group flex flex-col">
            <div class="relative aspect-square bg-slate-100 dark:bg-surface-800 overflow-hidden">
              <img
                :src="item.thumbnailUrl || item.googleUrl"
                :alt="item.description || 'Foto lokasi'"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div class="absolute top-2 left-2 flex flex-wrap gap-1">
                <span class="badge badge-neutral bg-white/90 dark:bg-surface-900/90">
                  {{ categoryLabel(item.locationAssociation?.category) }}
                </span>
                <span v-if="item.attribution" class="badge badge-info">Pelanggan</span>
              </div>
              <span class="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
                <Eye class="w-3 h-3" />
                {{ formatCompactNumber(mediaViews(item)) }}
              </span>
            </div>
            <div class="p-3 flex flex-col gap-2 flex-1">
              <p class="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                {{ item.description || 'Tanpa deskripsi' }}
              </p>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                {{ mediaDimensions(item) }} · {{ formatMediaDate(item.createTime) }}
              </p>
              <div class="mt-auto flex items-center justify-end gap-1">
                <button
                  class="p-2 text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 dark:text-slate-400 dark:hover:text-primary-400 rounded-xl transition-colors"
                  title="Lihat detail"
                  aria-label="Lihat detail foto"
                  @click="openDetail(item)"
                >
                  <Eye class="w-4 h-4" />
                </button>
                <button
                  v-if="isEditable(item)"
                  class="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 dark:text-slate-400 dark:hover:text-amber-400 rounded-xl transition-colors"
                  title="Ubah kategori"
                  aria-label="Ubah kategori foto"
                  @click="openEdit(item)"
                >
                  <Pencil class="w-4 h-4" />
                </button>
                <a
                  v-if="item.googleUrl"
                  :href="item.googleUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 dark:text-slate-400 dark:hover:text-blue-400 rounded-xl transition-colors"
                  title="Buka di Google"
                  aria-label="Buka foto di Google"
                >
                  <ExternalLink class="w-4 h-4" />
                </a>
                <button
                  class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 dark:text-slate-400 dark:hover:text-rose-400 rounded-xl transition-colors"
                  title="Hapus foto"
                  aria-label="Hapus foto"
                  @click="handleDelete(item)"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div
        v-if="!loading && !pageError && photos.length"
        class="px-4 py-3 border-t border-slate-200/60 dark:border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <p class="text-xs text-slate-500 dark:text-slate-400 text-center sm:text-left">
          Menampilkan
          <span class="font-bold text-slate-900 dark:text-white">{{ pageStart }}</span>–
          <span class="font-bold text-slate-900 dark:text-white">{{ pageEnd }}</span>
          dari <span class="font-bold text-slate-900 dark:text-white">{{ pagination.total }}</span> foto
        </p>
        <div class="flex items-center justify-center gap-1">
          <button
            class="btn btn-secondary btn-sm"
            :disabled="pagination.page <= 1"
            aria-label="Halaman sebelumnya"
            @click="goPage(pagination.page - 1)"
          >
            <ChevronLeft class="w-4 h-4" />
          </button>
          <button
            v-for="pg in visiblePages"
            :key="pg"
            class="btn btn-sm"
            :class="pg === pagination.page ? 'bg-primary-600 text-white border-primary-600' : 'btn-secondary'"
            @click="goPage(pg)"
          >
            {{ pg }}
          </button>
          <button
            class="btn btn-secondary btn-sm"
            :disabled="pagination.page >= pagination.totalPages"
            aria-label="Halaman berikutnya"
            @click="goPage(pagination.page + 1)"
          >
            <ChevronRight class="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>

    <MediaPicker :show="showMediaPicker" @select="handleMediaSelect" @close="showMediaPicker = false" />

    <!-- Modal detail -->
    <div
      v-if="detailItem"
      class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-detail-title"
      @click.self="closeDetail"
    >
      <div class="card w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div class="card-header flex items-center justify-between gap-3">
          <h3 id="photo-detail-title" class="text-lg font-semibold text-slate-900 dark:text-white">Detail Foto</h3>
          <button class="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white" aria-label="Tutup detail" @click="closeDetail">
            <X class="w-5 h-5" />
          </button>
        </div>
        <div class="card-body space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-start gap-4">
            <div class="w-32 h-32 shrink-0 rounded-xl overflow-hidden bg-slate-100 dark:bg-surface-800 flex items-center justify-center">
              <img
                :src="detailItem.googleUrl || detailItem.thumbnailUrl"
                :alt="detailItem.description || 'Foto lokasi'"
                class="w-full h-full object-cover"
              />
            </div>

            <div class="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <p class="text-xs text-slate-500 dark:text-slate-400">Kategori</p>
                <p class="font-medium text-slate-900 dark:text-white">{{ categoryLabel(detailItem.locationAssociation?.category) }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500 dark:text-slate-400">Sumber</p>
                <p class="font-medium text-slate-900 dark:text-white">{{ mediaSource(detailItem) === 'customer' ? 'Pelanggan' : 'Pemilik' }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500 dark:text-slate-400">Dimensi</p>
                <p class="font-medium text-slate-900 dark:text-white">{{ mediaDimensions(detailItem) }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500 dark:text-slate-400">Tayangan</p>
                <p class="font-medium text-slate-900 dark:text-white">{{ formatNumber(mediaViews(detailItem)) }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500 dark:text-slate-400">Dibuat</p>
                <p class="font-medium text-slate-900 dark:text-white">{{ formatMediaDate(detailItem.createTime) }}</p>
              </div>
              <div>
                <p class="text-xs text-slate-500 dark:text-slate-400">Format</p>
                <p class="font-medium text-slate-900 dark:text-white">{{ detailItem.mediaFormat || 'PHOTO' }}</p>
              </div>
            </div>
          </div>

          <div v-if="detailItem.description">
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-1">Deskripsi</p>
            <p class="text-sm text-slate-700 dark:text-slate-300">{{ detailItem.description }}</p>
          </div>

          <div
            v-if="detailItem.attribution"
            class="rounded-xl border border-blue-200/60 dark:border-blue-800/40 bg-blue-50/60 dark:bg-blue-900/10 p-3 flex items-start gap-3"
          >
            <img
              v-if="detailItem.attribution.profilePhotoUrl"
              :src="detailItem.attribution.profilePhotoUrl"
              alt=""
              class="w-9 h-9 rounded-full object-cover"
            />
            <div class="min-w-0 text-sm">
              <p class="font-medium text-slate-900 dark:text-white">Foto dari {{ detailItem.attribution.profileName || 'pelanggan' }}</p>
              <div class="flex flex-wrap gap-3 mt-1 text-xs">
                <a
                  v-if="detailItem.attribution.profileUrl"
                  :href="detailItem.attribution.profileUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-blue-600 dark:text-blue-400 hover:underline"
                >Profil pelanggan</a>
                <a
                  v-if="detailItem.attribution.takedownUrl"
                  :href="detailItem.attribution.takedownUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-rose-600 dark:text-rose-400 hover:underline"
                >Laporkan foto</a>
              </div>
            </div>
          </div>
        </div>
        <div class="px-6 py-4 border-t border-slate-200/60 dark:border-white/[0.06] flex justify-end gap-2">
          <a
            v-if="detailItem.googleUrl"
            :href="detailItem.googleUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-secondary btn-sm"
          >
            <ExternalLink class="w-4 h-4" />
            Buka di Google
          </a>
          <button class="btn btn-secondary btn-sm" @click="closeDetail">Tutup</button>
        </div>
      </div>
    </div>

    <!-- Modal edit kategori -->
    <div
      v-if="editingItem"
      class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-edit-title"
      @click.self="editingItem = null"
    >
      <div class="card w-full max-w-sm">
        <div class="card-header">
          <h3 id="photo-edit-title" class="text-lg font-semibold text-slate-900 dark:text-white">Ubah Kategori</h3>
        </div>
        <div class="card-body space-y-4">
          <div>
            <label class="label" for="edit-category">Kategori baru</label>
            <select id="edit-category" v-model="editCategory" class="select">
              <option v-for="opt in EDITABLE_CATEGORIES" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
            </select>
            <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">Cover dan profil tidak bisa diubah dari sini.</p>
          </div>
          <p v-if="editError" class="text-sm text-rose-600 dark:text-rose-400">{{ editError }}</p>
          <div class="flex justify-end gap-2">
            <button class="btn btn-secondary btn-sm" @click="editingItem = null">Batal</button>
            <button class="btn-primary btn-sm" :disabled="savingCategory" @click="saveCategory">
              {{ savingCategory ? 'Menyimpan...' : 'Simpan' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, type Component } from 'vue'
import {
  googleBusinessService,
  type GoogleMediaItem,
  type MediaSummary,
  type PhotoUploadPayload,
} from '@/services/googleBusinessService'
import type { MediaItem } from '@/services/mediaService'
import { getMediaUrl } from '@/lib/mediaUrl'
import {
  EDITABLE_CATEGORIES,
  MEDIA_CATEGORIES,
  PAGE_SIZES,
  SORT_OPTIONS,
  categoryLabel,
  formatBytes,
  formatCompactNumber,
  formatMediaDate,
  mediaDimensions,
  mediaSource,
  mediaViews,
  validatePhoto,
  type MediaFilters,
} from '@/lib/googleBusinessPhoto'
import PageHeader from '@/components/PageHeader.vue'
import SearchInput from '@/components/common/SearchInput.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import MediaPicker from '@/components/media/MediaPicker.vue'
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  ImagePlus,
  Images,
  Link2,
  Pencil,
  RefreshCw,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-vue-next'

type UploadMode = 'media' | 'file' | 'url'

interface LocationOption {
  _v4name: string
  title?: string
  name?: string
}

const emptySummary = (): MediaSummary => ({
  total: 0,
  owner: 0,
  customer: 0,
  totalViews: 0,
  byCategory: {},
})

const breadcrumbs = computed(() => [
  { name: 'Dashboard', path: '/' },
  { name: 'Google Business', path: '/google-business' },
  { name: 'Foto', path: '/google-business/photos' },
])

const locations = ref<LocationOption[]>([])
const selectedLocation = ref('')
const loadingLocations = ref(true)
const pageError = ref('')

const photos = ref<GoogleMediaItem[]>([])
const loading = ref(false)
const summary = ref<MediaSummary>(emptySummary())
const pagination = ref({ page: 1, pageSize: 24, total: 0, totalPages: 1 })
const truncated = ref(false)
const fetchedAt = ref('')

const filters = reactive<MediaFilters>({
  q: '',
  category: '',
  source: '',
  sort: 'newest',
  pageSize: 24,
})

const sourceTabs: { value: UploadMode; label: string; icon: Component }[] = [
  { value: 'media', label: 'Media Library', icon: Images },
  { value: 'file', label: 'Unggah File', icon: Upload },
  { value: 'url', label: 'URL Publik', icon: Link2 },
]

const uploadMode = ref<UploadMode>('media')
const selectedMedia = ref<MediaItem | null>(null)
const selectedFile = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const filePreviewUrl = ref('')
const photoUrl = ref('')
const category = ref('ADDITIONAL')
const description = ref('')
const uploading = ref(false)
const uploadMsg = ref('')
const uploadMsgType = ref<'success' | 'error' | ''>('')
const showMediaPicker = ref(false)
const imageDimensions = ref<{ width: number; height: number } | null>(null)
const loadingPreview = ref(false)

const detailItem = ref<GoogleMediaItem | null>(null)
const editingItem = ref<GoogleMediaItem | null>(null)
const editCategory = ref('ADDITIONAL')
const editError = ref('')
const savingCategory = ref(false)

let searchTimer: ReturnType<typeof setTimeout> | null = null

const selectedLocationTitle = computed(() => {
  const found = locations.value.find(loc => loc._v4name === selectedLocation.value)
  return found?.title || found?.name || ''
})

const hasFilters = computed(() => Boolean(filters.q.trim() || filters.category || filters.source))

const pageStart = computed(() => (pagination.value.total ? (pagination.value.page - 1) * pagination.value.pageSize + 1 : 0))
const pageEnd = computed(() => Math.min(pagination.value.page * pagination.value.pageSize, pagination.value.total))

const visiblePages = computed(() => {
  const { page, totalPages } = pagination.value
  const start = Math.max(1, page - 2)
  const end = Math.min(totalPages, page + 2)
  const pages: number[] = []
  for (let index = start; index <= end; index++) pages.push(index)
  return pages
})

const previewUrl = computed(() => {
  if (uploadMode.value === 'media') return selectedMedia.value ? getMediaUrl(selectedMedia.value.path) : ''
  if (uploadMode.value === 'file') return filePreviewUrl.value
  return photoUrl.value.trim()
})

const validation = computed(() => {
  const result = { errors: [] as string[], warnings: [] as string[] }

  if (uploadMode.value === 'media' && selectedMedia.value) {
    const checked = validatePhoto({
      type: selectedMedia.value.mimeType,
      size: selectedMedia.value.size,
      width: imageDimensions.value?.width,
      height: imageDimensions.value?.height,
      category: category.value,
    })
    result.errors.push(...checked.errors)
    result.warnings.push(...checked.warnings)
  } else if (uploadMode.value === 'file' && selectedFile.value) {
    const checked = validatePhoto({
      type: selectedFile.value.type,
      size: selectedFile.value.size,
      width: imageDimensions.value?.width,
      height: imageDimensions.value?.height,
      category: category.value,
    })
    result.errors.push(...checked.errors)
    result.warnings.push(...checked.warnings)
  } else if (uploadMode.value === 'url' && photoUrl.value.trim() && !/^https?:\/\//i.test(photoUrl.value.trim())) {
    result.errors.push('URL harus diawali http:// atau https://')
  }

  return result
})

const canUpload = computed(() => {
  if (!selectedLocation.value || uploading.value || validation.value.errors.length) return false
  if (uploadMode.value === 'media') return Boolean(selectedMedia.value)
  if (uploadMode.value === 'file') return Boolean(selectedFile.value)
  return /^https?:\/\//i.test(photoUrl.value.trim())
})

const fetchedLabel = computed(() => {
  if (!fetchedAt.value) return ''
  const date = new Date(fetchedAt.value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
})

const formatNumber = (value?: number | null) => new Intl.NumberFormat('id-ID').format(Number(value) || 0)

const isEditable = (item: GoogleMediaItem) => {
  const value = item.locationAssociation?.category
  return Boolean(value && value !== 'COVER' && value !== 'PROFILE')
}

const readImageDimensions = (src: string) => new Promise<{ width: number; height: number } | null>((resolve) => {
  const image = new Image()
  image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
  image.onerror = () => resolve(null)
  image.src = src
})

const syncDimensions = async (src: string) => {
  imageDimensions.value = null
  if (!src) return
  loadingPreview.value = true
  const dimensions = await readImageDimensions(src)
  if (previewUrl.value === src) imageDimensions.value = dimensions
  loadingPreview.value = false
}

const revokeFilePreview = () => {
  if (filePreviewUrl.value) URL.revokeObjectURL(filePreviewUrl.value)
  filePreviewUrl.value = ''
}

const setFile = (file: File | null) => {
  revokeFilePreview()
  selectedFile.value = file
  imageDimensions.value = null
  if (!file) return
  filePreviewUrl.value = URL.createObjectURL(file)
  syncDimensions(filePreviewUrl.value)
}

const setUploadMode = (mode: UploadMode) => {
  if (uploadMode.value === mode) return
  uploadMode.value = mode
  uploadMsg.value = ''
  imageDimensions.value = null
  if (mode !== 'media') selectedMedia.value = null
  if (mode !== 'file') {
    setFile(null)
    if (fileInput.value) fileInput.value.value = ''
  }
  if (mode !== 'url') photoUrl.value = ''
}

const handleFileChange = (event: Event) => {
  const files = (event.target as HTMLInputElement).files
  setFile(files?.[0] || null)
}

const handleMediaSelect = (media: MediaItem) => {
  selectedMedia.value = media
  showMediaPicker.value = false
  syncDimensions(getMediaUrl(media.path))
}

const clearSource = () => {
  selectedMedia.value = null
  setFile(null)
  photoUrl.value = ''
  imageDimensions.value = null
  description.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

// Tombol X pada pratinjau: hanya buang sumber foto, deskripsi dipertahankan.
const clearPhotoSelection = () => {
  selectedMedia.value = null
  setFile(null)
  photoUrl.value = ''
  imageDimensions.value = null
  uploadMsg.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

const loadPhotos = async (page = 1, refresh = false) => {
  if (!selectedLocation.value) return
  loading.value = true
  pageError.value = ''
  try {
    const data = await googleBusinessService.listMedia(selectedLocation.value, {
      page,
      pageSize: filters.pageSize,
      q: filters.q,
      category: filters.category,
      source: filters.source,
      sort: filters.sort,
      refresh,
    })
    photos.value = data.mediaItems || []
    pagination.value = data.pagination
    summary.value = data.summary || emptySummary()
    truncated.value = Boolean(data.truncated)
    fetchedAt.value = data.fetchedAt || ''
  } catch (error: any) {
    pageError.value = error.message || 'Gagal memuat foto'
    photos.value = []
  } finally {
    loading.value = false
  }
}

const loadLocations = async () => {
  loadingLocations.value = true
  try {
    const data = await googleBusinessService.listLocations()
    locations.value = data.locations || []
    if (!locations.value.some(loc => loc._v4name === selectedLocation.value)) {
      selectedLocation.value = locations.value[0]?._v4name || ''
    }
  } catch (error: any) {
    pageError.value = error.message || 'Gagal memuat lokasi'
  } finally {
    loadingLocations.value = false
  }
}

const onSearch = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadPhotos(1), 400)
}

const resetFilters = () => {
  filters.q = ''
  filters.category = ''
  filters.source = ''
  filters.sort = 'newest'
  filters.pageSize = 24
  loadPhotos(1)
}

const goPage = (page: number) => {
  if (page < 1 || page > pagination.value.totalPages || page === pagination.value.page) return
  loadPhotos(page)
}

const refresh = () => loadPhotos(pagination.value.page, true)

const handleUpload = async () => {
  if (!canUpload.value) return
  if (category.value === 'COVER' || category.value === 'PROFILE') {
    const label = categoryLabel(category.value)
    if (!confirm(`Kategori ${label} hanya satu per lokasi. Foto lama akan diganti. Lanjutkan?`)) return
  }

  uploading.value = true
  uploadMsg.value = ''
  try {
    const payload: PhotoUploadPayload = {
      category: category.value,
      description: description.value,
      file: uploadMode.value === 'file' ? selectedFile.value || undefined : undefined,
      mediaId: uploadMode.value === 'media' ? selectedMedia.value?.id : undefined,
      photoUrl: uploadMode.value === 'url' ? photoUrl.value.trim() : undefined,
    }
    await googleBusinessService.uploadPhoto(selectedLocation.value, payload)
    uploadMsg.value = 'Foto berhasil diunggah ke profil bisnis.'
    uploadMsgType.value = 'success'
    clearSource()
    await loadPhotos(1, true)
  } catch (error: any) {
    uploadMsg.value = error.message || 'Gagal mengunggah foto'
    uploadMsgType.value = 'error'
  } finally {
    uploading.value = false
  }
}

const openDetail = async (item: GoogleMediaItem) => {
  detailItem.value = item
  try {
    detailItem.value = await googleBusinessService.getMedia(item.name)
  } catch {
    // Tetap tampilkan data dari daftar bila detail gagal dimuat.
  }
}

const closeDetail = () => {
  detailItem.value = null
}

const openEdit = (item: GoogleMediaItem) => {
  const current = item.locationAssociation?.category
  editCategory.value = EDITABLE_CATEGORIES.some(opt => opt.value === current) ? String(current) : 'ADDITIONAL'
  editError.value = ''
  editingItem.value = item
}

const saveCategory = async () => {
  if (!editingItem.value) return
  savingCategory.value = true
  editError.value = ''
  try {
    await googleBusinessService.updateMediaCategory(editingItem.value.name, editCategory.value)
    editingItem.value = null
    await loadPhotos(pagination.value.page)
  } catch (error: any) {
    editError.value = error.message || 'Gagal mengubah kategori'
  } finally {
    savingCategory.value = false
  }
}

const handleDelete = async (item: GoogleMediaItem) => {
  if (!confirm('Hapus foto ini dari Google?')) return
  try {
    await googleBusinessService.deleteMedia(item.name)
    const targetPage = photos.value.length === 1 && pagination.value.page > 1
      ? pagination.value.page - 1
      : pagination.value.page
    await loadPhotos(targetPage)
  } catch (error: any) {
    alert(error.message || 'Gagal menghapus foto')
  }
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  closeDetail()
  editingItem.value = null
  showMediaPicker.value = false
}

watch(selectedLocation, () => {
  filters.q = ''
  filters.category = ''
  filters.source = ''
  filters.sort = 'newest'
  if (selectedLocation.value) loadPhotos(1)
})

watch(category, (value) => {
  if (value === 'COVER') description.value = ''
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  loadLocations()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  if (searchTimer) clearTimeout(searchTimer)
  revokeFilePreview()
})
</script>
