import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Car,
  Check,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  LoadingState,
  StatusBadge,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import {
  addVehicleVideo,
  deleteVehicleMedia,
  reorderVehicleMedia,
  setPrimaryVehicleImage,
  updateVehicleVideo,
  uploadVehicleImages,
} from '../../services/media.service';
import {
  getAdminVehicleById,
  listAdminVehicles,
} from '../../services/vehicle.service';
import type { VehicleMediaItem } from '../../types/media';
import type {
  VehicleDetailItem,
  VehicleItem,
  VehicleStatus,
} from '../../types/vehicle';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILES_PER_UPLOAD = 10;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

interface PendingUploadFile {
  id: string;
  file: File;
  previewUrl: string;
}

function moveArrayItem<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }
  const copy = [...items];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

export function VehicleMediaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialVehicleIdParam = searchParams.get('vehicleId');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Left Column: Vehicle Selector State
  const [vehicleList, setVehicleList] = useState<VehicleItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | ''>('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    initialVehicleIdParam
  );
  const selectedVehicleIdRef = useRef<string | null>(initialVehicleIdParam);
  selectedVehicleIdRef.current = selectedVehicleId;
  const listRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);

  // Right Column: Selected Vehicle Detail & Media State
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleDetailItem | null>(
    null
  );
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailErrorCode, setDetailErrorCode] = useState<string | undefined>(
    undefined
  );

  // Media Workspace Operations State
  const [orderedImages, setOrderedImages] = useState<VehicleMediaItem[]>([]);
  const [orderedVideos, setOrderedVideos] = useState<VehicleMediaItem[]>([]);
  const [pendingUploads, setPendingUploads] = useState<PendingUploadFile[]>([]);
  const pendingUploadsRef = useRef<PendingUploadFile[]>([]);
  pendingUploadsRef.current = pendingUploads;
  const [uploading, setUploading] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [settingPrimaryId, setSettingPrimaryId] = useState<string | null>(null);

  // Video Form & Inline Edit State
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [addingVideo, setAddingVideo] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editingVideoUrl, setEditingVideoUrl] = useState('');
  const [savingVideoEdit, setSavingVideoEdit] = useState(false);

  // Delete Confirmation & Feedback Banner
  const [deleteMediaTarget, setDeleteMediaTarget] =
    useState<VehicleMediaItem | null>(null);
  const [deletingMedia, setDeletingMedia] = useState(false);
  const [deleteMediaError, setDeleteMediaError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const revokeUploadUrls = useCallback((items: PendingUploadFile[]) => {
    for (const item of items) {
      URL.revokeObjectURL(item.previewUrl);
    }
  }, []);

  const clearPendingUploads = useCallback(() => {
    revokeUploadUrls(pendingUploadsRef.current);
    setPendingUploads([]);
  }, [revokeUploadUrls]);

  const loadVehicleList = useCallback(async () => {
    const requestId = ++listRequestIdRef.current;
    setListLoading(true);
    setListError(null);
    try {
      const result = await listAdminVehicles({
        search: searchQuery.trim() || undefined,
        status: statusFilter || undefined,
        includeArchived,
        sort: 'newest',
        limit: 50,
      });
      if (requestId !== listRequestIdRef.current) {
        return;
      }
      setVehicleList(result.items);
      if (!selectedVehicleIdRef.current && result.items.length > 0) {
        const firstId = result.items[0].id;
        setSelectedVehicleId(firstId);
        setSearchParams({ vehicleId: firstId }, { replace: true });
      }
    } catch (err) {
      if (requestId !== listRequestIdRef.current) {
        return;
      }
      const parsed = extractApiError(err, 'Gagal memuat daftar kendaraan.');
      setListError(parsed.message);
    } finally {
      if (requestId === listRequestIdRef.current) {
        setListLoading(false);
      }
    }
  }, [searchQuery, statusFilter, includeArchived, setSearchParams]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadVehicleList();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [loadVehicleList]);

  const loadSelectedVehicleDetail = useCallback(async (vehicleId: string) => {
    const requestId = ++detailRequestIdRef.current;
    setDetailLoading(true);
    setDetailError(null);
    setDetailErrorCode(undefined);
    try {
      const detail = await getAdminVehicleById(vehicleId);
      if (requestId !== detailRequestIdRef.current) {
        return;
      }
      setSelectedVehicle(detail);
      const mediaList = detail.media ?? [];
      setOrderedImages(mediaList.filter((m) => m.type === 'IMAGE'));
      setOrderedVideos(mediaList.filter((m) => m.type === 'VIDEO'));
    } catch (err) {
      if (requestId !== detailRequestIdRef.current) {
        return;
      }
      const parsed = extractApiError(
        err,
        'Gagal memuat data media kendaraan.'
      );
      setDetailError(parsed.message);
      setDetailErrorCode(parsed.code);
      setSelectedVehicle(null);
    } finally {
      if (requestId === detailRequestIdRef.current) {
        setDetailLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!selectedVehicleId) {
      detailRequestIdRef.current += 1;
      setSelectedVehicle(null);
      setOrderedImages([]);
      setOrderedVideos([]);
      return;
    }
    void loadSelectedVehicleDetail(selectedVehicleId);
  }, [selectedVehicleId, loadSelectedVehicleDetail]);

  // Revoke sisa blob URLs dan batalkan stale request guard hanya saat unmount
  useEffect(() => {
    return () => {
      listRequestIdRef.current += 1;
      detailRequestIdRef.current += 1;
      for (const item of pendingUploadsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const handleSelectVehicle = (id: string) => {
    setActionError(null);
    setActionSuccess(null);
    clearPendingUploads();
    setEditingVideoId(null);
    setSelectedVehicleId(id);
    setSearchParams({ vehicleId: id });
  };

  const serverOrderedMediaIds = useMemo(() => {
    const allMedia = selectedVehicle?.media ?? [];
    const serverImages = allMedia.filter((m) => m.type === 'IMAGE').map((m) => m.id);
    const serverVideos = allMedia.filter((m) => m.type === 'VIDEO').map((m) => m.id);
    return [...serverImages, ...serverVideos];
  }, [selectedVehicle]);

  const currentOrderedMediaIds = useMemo(
    () => [
      ...orderedImages.map((m) => m.id),
      ...orderedVideos.map((m) => m.id),
    ],
    [orderedImages, orderedVideos]
  );

  const hasOrderChanges = useMemo(() => {
    if (serverOrderedMediaIds.length !== currentOrderedMediaIds.length) {
      return false;
    }
    return serverOrderedMediaIds.some(
      (id, idx) => id !== currentOrderedMediaIds[idx]
    );
  }, [serverOrderedMediaIds, currentOrderedMediaIds]);

  const handleFileSelection = (event: ChangeEvent<HTMLInputElement>) => {
    setActionError(null);
    setActionSuccess(null);

    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) {
      return;
    }

    if (files.length > MAX_FILES_PER_UPLOAD) {
      setActionError(
        `Maksimal ${MAX_FILES_PER_UPLOAD} gambar per unggahan.`
      );
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      return;
    }

    const validated: PendingUploadFile[] = [];
    for (const file of files) {
      if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
        setActionError(
          `Format "${file.name}" (${file.type || 'unknown'}) tidak didukung. Gunakan JPG, PNG, atau WEBP.`
        );
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setActionError(
          `Ukuran file "${file.name}" melebihi batas maksimal 5 MB.`
        );
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
      validated.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    revokeUploadUrls(pendingUploadsRef.current);
    setPendingUploads(validated);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRemovePendingUpload = (id: string) => {
    setPendingUploads((prev) => {
      const removed = prev.find((item) => item.id === id);
      if (removed) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleUploadImages = async () => {
    if (!selectedVehicle || pendingUploads.length === 0) {
      return;
    }
    setUploading(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const uploaded = await uploadVehicleImages(
        selectedVehicle.id,
        pendingUploads.map((p) => p.file)
      );
      clearPendingUploads();
      setActionSuccess(
        `${uploaded.length} foto berhasil diunggah ke unit "${selectedVehicle.name}".`
      );
      await Promise.all([
        loadSelectedVehicleDetail(selectedVehicle.id),
        loadVehicleList(),
      ]);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal mengunggah foto kendaraan.');
      setActionError(`${parsed.message} (${parsed.code})`);
    } finally {
      setUploading(false);
    }
  };

  const handleSetPrimary = async (mediaId: string) => {
    if (!selectedVehicle) {
      return;
    }
    setSettingPrimaryId(mediaId);
    setActionError(null);
    setActionSuccess(null);

    try {
      await setPrimaryVehicleImage(selectedVehicle.id, mediaId);
      setActionSuccess('Foto utama (Primary Image) berhasil diperbarui.');
      await Promise.all([
        loadSelectedVehicleDetail(selectedVehicle.id),
        loadVehicleList(),
      ]);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal mengatur primary image.');
      setActionError(`${parsed.message} (${parsed.code})`);
    } finally {
      setSettingPrimaryId(null);
    }
  };

  const handleSaveOrder = async () => {
    if (!selectedVehicle || !hasOrderChanges || currentOrderedMediaIds.length === 0) {
      return;
    }
    setSavingOrder(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await reorderVehicleMedia(selectedVehicle.id, currentOrderedMediaIds);
      setActionSuccess('Urutan foto dan video berhasil disimpan.');
      await loadSelectedVehicleDetail(selectedVehicle.id);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal menyimpan urutan media.');
      setActionError(`${parsed.message} (${parsed.code})`);
    } finally {
      setSavingOrder(false);
    }
  };

  const handleResetOrder = () => {
    const mediaList = selectedVehicle?.media ?? [];
    setOrderedImages(mediaList.filter((m) => m.type === 'IMAGE'));
    setOrderedVideos(mediaList.filter((m) => m.type === 'VIDEO'));
  };

  const handleAddVideo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedVehicle) {
      return;
    }
    const trimmedUrl = videoUrlInput.trim();
    if (!trimmedUrl) {
      return;
    }

    setAddingVideo(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await addVehicleVideo(selectedVehicle.id, { url: trimmedUrl });
      setVideoUrlInput('');
      setActionSuccess('URL video eksternal berhasil ditambahkan.');
      await loadSelectedVehicleDetail(selectedVehicle.id);
    } catch (err) {
      const parsed = extractApiError(
        err,
        'Gagal menambahkan URL video eksternal.'
      );
      setActionError(`${parsed.message} (${parsed.code})`);
    } finally {
      setAddingVideo(false);
    }
  };

  const handleSaveVideoEdit = async (mediaId: string) => {
    if (!selectedVehicle || !editingVideoUrl.trim()) {
      return;
    }
    setSavingVideoEdit(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      await updateVehicleVideo(selectedVehicle.id, mediaId, {
        url: editingVideoUrl.trim(),
      });
      setEditingVideoId(null);
      setEditingVideoUrl('');
      setActionSuccess('URL video eksternal berhasil diperbarui.');
      await loadSelectedVehicleDetail(selectedVehicle.id);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memperbarui URL video.');
      setActionError(`${parsed.message} (${parsed.code})`);
    } finally {
      setSavingVideoEdit(false);
    }
  };

  const handleConfirmDeleteMedia = async () => {
    if (!selectedVehicle || !deleteMediaTarget) {
      return;
    }
    setDeletingMedia(true);
    setDeleteMediaError(null);
    setActionSuccess(null);

    try {
      const result = await deleteVehicleMedia(
        selectedVehicle.id,
        deleteMediaTarget.id
      );
      setDeleteMediaTarget(null);
      setActionSuccess(
        result.promotedPrimaryMediaId
          ? 'Foto primary dihapus dan foto berikutnya otomatis dipromosikan menjadi primary image.'
          : 'Media berhasil dihapus dan file storage diantrekan ke StorageCleanupJob.'
      );
      await Promise.all([
        loadSelectedVehicleDetail(selectedVehicle.id),
        loadVehicleList(),
      ]);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal menghapus media kendaraan.');
      setDeleteMediaError(parsed.message);
    } finally {
      setDeletingMedia(false);
    }
  };

  const isArchived = selectedVehicle?.isArchived ?? false;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Vehicle Media Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kelola galeri foto multi-angle (upload, primary image, reorder) serta tautan
            video eksternal untuk setiap kendaraan.
          </p>
        </div>

        <Link
          to="/admin/vehicles"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Vehicle Management
        </Link>
      </div>

      {/* Strict Desktop 2-Column Layout (PRD Section 7.3) */}
      <div className="grid grid-cols-12 items-start gap-6">
        {/* KOLOM KIRI: Pemilih Kendaraan */}
        <div className="col-span-4 rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4">
            <div className="text-sm font-bold text-slate-900">
              Pilih Unit Kendaraan
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Klik unit untuk melihat dan mengelola media foto serta video.
            </p>

            <div className="mt-3 space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama / merek / model..."
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-amber-600"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter status kendaraan"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as VehicleStatus | '')
                  }
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 outline-none focus:border-amber-600"
                >
                  <option value="">Semua Status</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="AVAILABLE">AVAILABLE</option>
                  <option value="BOOKING">BOOKING</option>
                  <option value="SOLD">SOLD</option>
                </select>

                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={includeArchived}
                    onChange={(e) => setIncludeArchived(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-brand-accent"
                  />
                  Arsip
                </label>
              </div>
            </div>
          </div>

          <div className="max-h-[680px] divide-y divide-slate-100 overflow-y-auto">
            {listLoading && (
              <div className="p-4">
                <LoadingState variant="inline" message="Memuat daftar unit..." />
              </div>
            )}

            {!listLoading && listError && (
              <div className="p-4">
                <ErrorAlert
                  message={listError}
                  onRetry={() => void loadVehicleList()}
                />
              </div>
            )}

            {!listLoading && !listError && vehicleList.length === 0 && (
              <div className="p-4">
                <EmptyState
                  title="Unit tidak ditemukan"
                  description="Tidak ada kendaraan yang sesuai dengan filter."
                />
              </div>
            )}

            {!listLoading &&
              !listError &&
              vehicleList.map((item) => {
                const isSelected = item.id === selectedVehicleId;
                const mediaCount = item.media?.length ?? 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectVehicle(item.id)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-amber-50/90 ring-1 ring-inset ring-amber-400'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {item.primaryImageUrl ? (
                      <img
                        src={item.primaryImageUrl}
                        alt={item.name}
                        className="h-11 w-14 shrink-0 rounded-md border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-100 text-slate-400">
                        <Car className="h-4 w-4" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-slate-900">
                        {item.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                        <span>{item.year}</span>
                        <span>•</span>
                        <span>{mediaCount} media</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <StatusBadge status={item.status} />
                        {item.isArchived && <StatusBadge status="ARCHIVED" />}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>

        {/* KOLOM KANAN: Workspace Media Unit Terpilih */}
        <div className="col-span-8 space-y-6">
          {!selectedVehicleId && (
            <EmptyState
              icon={<ImageIcon className="h-6 w-6" />}
              title="Pilih kendaraan terlebih dahulu"
              description="Gunakan daftar unit di kolom kiri untuk mulai mengunggah foto atau menambah URL video."
            />
          )}

          {selectedVehicleId && detailLoading && (
            <LoadingState message="Memuat galeri foto dan video unit..." />
          )}

          {selectedVehicleId && !detailLoading && detailError && (
            <ErrorAlert
              message={detailError}
              code={detailErrorCode}
              onRetry={() => void loadSelectedVehicleDetail(selectedVehicleId)}
            />
          )}

          {selectedVehicle && !detailLoading && (
            <>
              {/* Header Info Unit Terpilih */}
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-6 py-4 shadow-sm">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-bold text-slate-900">
                      {selectedVehicle.name}
                    </h2>
                    <StatusBadge status={selectedVehicle.status} size="md" />
                    {isArchived && <StatusBadge status="ARCHIVED" size="md" />}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedVehicle.brand} {selectedVehicle.model} (
                    {selectedVehicle.year}) • {orderedImages.length} Foto •{' '}
                    {orderedVideos.length} Video Eksternal
                  </p>
                </div>

                <div className="text-xs text-slate-500">
                  Slug:{' '}
                  <span className="font-mono font-medium text-slate-700">
                    {selectedVehicle.slug}
                  </span>
                </div>
              </div>

              {isArchived && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  Kendaraan ini berstatus <span className="font-bold">diarsipkan</span>.
                  Operasi upload foto, set primary, reorder, dan tambah video dinonaktifkan.
                </div>
              )}

              {actionSuccess && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{actionSuccess}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActionSuccess(null)}
                    className="font-semibold text-emerald-700 hover:underline"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {actionError && (
                <ErrorAlert
                  message={actionError}
                  onDismiss={() => setActionError(null)}
                />
              )}

              {/* Upload Multiple Photos */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Upload Foto Multi-Angle
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Format JPG, PNG, atau WEBP (maksimal 10 file per upload, 5 MB/file).
                    </p>
                  </div>

                  <label
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                      isArchived || uploading
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <Upload className="h-4 w-4" />
                    <span>Pilih File Foto</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      disabled={isArchived || uploading}
                      onChange={handleFileSelection}
                      className="hidden"
                    />
                  </label>
                </div>

                {pendingUploads.length > 0 && (
                  <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="grid grid-cols-5 gap-3">
                      {pendingUploads.map((item) => (
                        <div
                          key={item.id}
                          className="relative overflow-hidden rounded-lg border border-slate-200 bg-white"
                        >
                          <img
                            src={item.previewUrl}
                            alt={item.file.name}
                            className="h-24 w-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemovePendingUpload(item.id)}
                            aria-label="Hapus file terpilih"
                            className="absolute right-1 top-1 rounded-full bg-slate-900/80 p-1 text-white hover:bg-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                          <div className="truncate px-2 py-1 text-[10px] text-slate-600">
                            {item.file.name}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-600">
                        {pendingUploads.length} foto siap diunggah ke Supabase Storage
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={clearPendingUploads}
                          disabled={uploading}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleUploadImages()}
                          disabled={uploading || isArchived}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          {uploading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          {uploading
                            ? 'Mengunggah...'
                            : `Unggah ${pendingUploads.length} Foto`}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky/Inline Save Reorder Banner */}
              {hasOrderChanges && (
                <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 shadow-sm">
                  <div className="text-xs font-medium text-amber-950">
                    Anda telah mengubah urutan tampilan media. Klik{' '}
                    <span className="font-bold">Simpan Urutan</span> untuk
                    menerapkannya ke database.
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetOrder}
                      disabled={savingOrder}
                      className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      Batalkan Perubahan
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveOrder()}
                      disabled={savingOrder || isArchived}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-accent px-4 py-1.5 text-xs font-semibold text-white hover:bg-brand-accentHover disabled:opacity-60"
                    >
                      {savingOrder ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      {savingOrder ? 'Menyimpan...' : 'Simpan Urutan'}
                    </button>
                  </div>
                </div>
              )}

              {/* Photo Gallery & Reorder Section */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Galeri Foto ({orderedImages.length})
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Satu foto berstatus Primary ditampilkan sebagai thumbnail utama katalog.
                    </p>
                  </div>
                </div>

                {orderedImages.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      icon={<ImageIcon className="h-5 w-5" />}
                      title="Belum ada foto kendaraan"
                      description="Unggah satu atau beberapa foto di panel atas."
                    />
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-3 gap-4">
                    {orderedImages.map((img, index) => {
                      const isSettingPrimary = settingPrimaryId === img.id;
                      return (
                        <div
                          key={img.id}
                          className={`overflow-hidden rounded-xl border bg-white transition-shadow ${
                            img.isPrimary
                              ? 'border-amber-500 ring-2 ring-amber-400/40'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="relative h-44 bg-slate-100">
                            <img
                              src={img.url}
                              alt={`${selectedVehicle.name} #${index + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute left-2 top-2 flex items-center gap-1.5">
                              <span className="rounded bg-slate-900/80 px-2 py-0.5 text-[11px] font-bold text-white">
                                #{index + 1}
                              </span>
                              {img.isPrimary && (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  <Star className="h-3 w-3 fill-white" />
                                  PRIMARY
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isArchived || index === 0}
                                onClick={() =>
                                  setOrderedImages((prev) =>
                                    moveArrayItem(prev, index, index - 1)
                                  )
                                }
                                title="Geser ke kiri / sebelumnya"
                                className="rounded border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ArrowLeft className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={
                                  isArchived || index === orderedImages.length - 1
                                }
                                onClick={() =>
                                  setOrderedImages((prev) =>
                                    moveArrayItem(prev, index, index + 1)
                                  )
                                }
                                title="Geser ke kanan / berikutnya"
                                className="rounded border border-slate-300 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {!img.isPrimary && (
                                <button
                                  type="button"
                                  disabled={isArchived || isSettingPrimary}
                                  onClick={() => void handleSetPrimary(img.id)}
                                  className="inline-flex items-center gap-1 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                                >
                                  {isSettingPrimary ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Star className="h-3 w-3" />
                                  )}
                                  Set Primary
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteMediaError(null);
                                  setDeleteMediaTarget(img);
                                }}
                                title="Hapus Foto"
                                className="rounded border border-rose-200 bg-white p-1 text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* External Video URL Section */}
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      External Video URL ({orderedVideos.length})
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Menyimpan tautan video eksternal (`http`/`https`, mis. YouTube atau
                      Vimeo) tanpa file storage lokal.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={(e) => void handleAddVideo(e)}
                  className="mt-4 flex items-center gap-3"
                >
                  <div className="relative flex-1">
                    <Video className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="url"
                      required
                      value={videoUrlInput}
                      onChange={(e) => setVideoUrlInput(e.target.value)}
                      disabled={isArchived || addingVideo}
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-amber-600 disabled:bg-slate-100"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isArchived || addingVideo || !videoUrlInput.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {addingVideo ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                    Tambah Video
                  </button>
                </form>

                {orderedVideos.length === 0 ? (
                  <p className="mt-4 text-xs text-slate-500">
                    Belum ada URL video eksternal yang ditautkan ke unit ini.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {orderedVideos.map((vid, idx) => {
                      const isEditing = editingVideoId === vid.id;
                      return (
                        <div
                          key={vid.id}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                              V#{idx + 1}
                            </span>

                            {isEditing ? (
                              <input
                                type="url"
                                value={editingVideoUrl}
                                onChange={(e) => setEditingVideoUrl(e.target.value)}
                                className="flex-1 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none"
                              />
                            ) : (
                              <a
                                href={vid.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex min-w-0 items-center gap-1.5 truncate text-xs font-medium text-slate-800 hover:text-brand-accent"
                              >
                                <span className="truncate">{vid.url}</span>
                                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              </a>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  disabled={savingVideoEdit}
                                  onClick={() => void handleSaveVideoEdit(vid.id)}
                                  className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                                >
                                  <Check className="h-3 w-3" />
                                  Simpan
                                </button>
                                <button
                                  type="button"
                                  disabled={savingVideoEdit}
                                  onClick={() => {
                                    setEditingVideoId(null);
                                    setEditingVideoUrl('');
                                  }}
                                  className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                                >
                                  Batal
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  disabled={isArchived || idx === 0}
                                  onClick={() =>
                                    setOrderedVideos((prev) =>
                                      moveArrayItem(prev, idx, idx - 1)
                                    )
                                  }
                                  title="Geser ke atas"
                                  className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    isArchived || idx === orderedVideos.length - 1
                                  }
                                  onClick={() =>
                                    setOrderedVideos((prev) =>
                                      moveArrayItem(prev, idx, idx + 1)
                                    )
                                  }
                                  title="Geser ke bawah"
                                  className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingVideoId(vid.id);
                                    setEditingVideoUrl(vid.url);
                                  }}
                                  title="Edit URL Video"
                                  className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-100"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteMediaError(null);
                                    setDeleteMediaTarget(vid);
                                  }}
                                  title="Hapus Video"
                                  className="rounded border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Confirm Delete Media Dialog */}
      <ConfirmDialog
        isOpen={deleteMediaTarget !== null}
        onClose={() => setDeleteMediaTarget(null)}
        onConfirm={handleConfirmDeleteMedia}
        title={
          deleteMediaTarget?.type === 'VIDEO'
            ? 'Hapus Video Eksternal'
            : 'Hapus Foto Kendaraan'
        }
        variant="danger"
        loading={deletingMedia}
        errorMessage={deleteMediaError}
        confirmLabel="Ya, Hapus Media"
        description={
          deleteMediaTarget ? (
            <div className="space-y-2">
              <p>
                Apakah Anda yakin ingin menghapus media{' '}
                <span className="font-semibold text-slate-900">
                  {deleteMediaTarget.type}
                </span>{' '}
                ini?
              </p>
              {deleteMediaTarget.type === 'IMAGE' && (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs text-slate-600">
                  {deleteMediaTarget.isPrimary
                    ? 'Karena foto ini berstatus PRIMARY, sistem akan otomatis mempromosikan foto tersisa dengan urutan terkecil menjadi Primary Image.'
                    : 'File pada storage akan dihapus secara aman melalui mekanisme StorageCleanupJob.'}
                </p>
              )}
            </div>
          ) : null
        }
      />
    </div>
  );
}
