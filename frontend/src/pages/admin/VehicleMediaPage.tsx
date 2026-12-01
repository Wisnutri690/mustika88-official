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
  Save,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  ErrorAlert,
  LoadingState,
  StatusBadge,
  VideoDropzone,
} from '../../components/ui';
import { extractApiError } from '../../services/api';
import {
  deleteVehicleMedia,
  reorderVehicleMedia,
  setPrimaryVehicleImage,
  updateVehicleVideo,
  uploadVehicleImages,
  uploadVehicleVideo,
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
const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;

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

  const [vehicleList, setVehicleList] = useState<VehicleItem[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | ''>('');
  const [includeArchived, setIncludeArchived] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(
    initialVehicleIdParam,
  );
  const selectedVehicleIdRef = useRef<string | null>(initialVehicleIdParam);
  selectedVehicleIdRef.current = selectedVehicleId;
  const listRequestIdRef = useRef(0);
  const detailRequestIdRef = useRef(0);

  const [selectedVehicle, setSelectedVehicle] = useState<VehicleDetailItem | null>(
    null,
  );
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailErrorCode, setDetailErrorCode] = useState<string | undefined>(
    undefined,
  );

  const [orderedImages, setOrderedImages] = useState<VehicleMediaItem[]>([]);
  const [orderedVideos, setOrderedVideos] = useState<VehicleMediaItem[]>([]);
  const [pendingUploads, setPendingUploads] = useState<PendingUploadFile[]>([]);
  const pendingUploadsRef = useRef<PendingUploadFile[]>([]);
  pendingUploadsRef.current = pendingUploads;
  const [uploading, setUploading] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [settingPrimaryId, setSettingPrimaryId] = useState<string | null>(null);

  const [pendingVideoFile, setPendingVideoFile] = useState<File | null>(null);
  const [addingVideo, setAddingVideo] = useState(false);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editingVideoUrl, setEditingVideoUrl] = useState('');
  const [savingVideoEdit, setSavingVideoEdit] = useState(false);

  const [deleteMediaTarget, setDeleteMediaTarget] =
    useState<VehicleMediaItem | null>(null);
  const [deletingMedia, setDeletingMedia] = useState(false);
  const [deleteMediaError, setDeleteMediaError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionErrorCode, setActionErrorCode] = useState<string | undefined>(undefined);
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

  const setSearchParamsRef = useRef(setSearchParams);
  setSearchParamsRef.current = setSearchParams;
  const isInitialListMountRef = useRef(true);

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
        setSearchParamsRef.current({ vehicleId: firstId }, { replace: true });
      }
    } catch (err) {
      if (requestId !== listRequestIdRef.current) {
        return;
      }
      const parsed = extractApiError(err, 'Gagal memuat daftar unit.');
      setListError(parsed.message);
    } finally {
      if (requestId === listRequestIdRef.current) {
        setListLoading(false);
      }
    }
  }, [searchQuery, statusFilter, includeArchived]);

  useEffect(() => {
    if (isInitialListMountRef.current) {
      isInitialListMountRef.current = false;
      void loadVehicleList();
      return;
    }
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
      const parsed = extractApiError(err, 'Gagal memuat media unit.');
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
    [orderedImages, orderedVideos],
  );

  const hasOrderChanges = useMemo(() => {
    if (serverOrderedMediaIds.length !== currentOrderedMediaIds.length) {
      return false;
    }
    return serverOrderedMediaIds.some(
      (id, idx) => id !== currentOrderedMediaIds[idx],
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
      setActionError(`Maksimal ${MAX_FILES_PER_UPLOAD} gambar per unggahan.`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const validated: PendingUploadFile[] = [];
    for (const file of files) {
      if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
        setActionError(`Format "${file.name}" harus JPG, PNG, atau WEBP.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setActionError(`Ukuran "${file.name}" melebihi 4 MB.`);
        if (fileInputRef.current) fileInputRef.current.value = '';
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
    setActionErrorCode(undefined);
    setActionSuccess(null);

    try {
      const uploaded = await uploadVehicleImages(
        selectedVehicle.id,
        pendingUploads.map((p) => p.file),
      );
      clearPendingUploads();
      setActionSuccess(`${uploaded.length} foto berhasil diunggah.`);
      await Promise.all([
        loadSelectedVehicleDetail(selectedVehicle.id),
        loadVehicleList(),
      ]);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal mengunggah foto.');
      setActionErrorCode(parsed.code);
      setActionError(parsed.message);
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
      setActionSuccess('Foto utama berhasil diperbarui.');
      await Promise.all([
        loadSelectedVehicleDetail(selectedVehicle.id),
        loadVehicleList(),
      ]);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal mengatur foto utama.');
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
    if (!selectedVehicle || !pendingVideoFile) {
      return;
    }

    setAddingVideo(true);
    setActionError(null);
    setActionErrorCode(undefined);
    setActionSuccess(null);

    try {
      await uploadVehicleVideo(selectedVehicle.id, pendingVideoFile);
      setPendingVideoFile(null);
      setActionSuccess('Video unit berhasil diunggah.');
      await loadSelectedVehicleDetail(selectedVehicle.id);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal mengunggah video unit.');
      setActionErrorCode(parsed.code);
      setActionError(parsed.message);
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
      setActionSuccess('Link video berhasil diperbarui.');
      await loadSelectedVehicleDetail(selectedVehicle.id);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal memperbarui link video.');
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
      await deleteVehicleMedia(selectedVehicle.id, deleteMediaTarget.id);
      setDeleteMediaTarget(null);
      setActionSuccess('Media berhasil dihapus.');
      await Promise.all([
        loadSelectedVehicleDetail(selectedVehicle.id),
        loadVehicleList(),
      ]);
    } catch (err) {
      const parsed = extractApiError(err, 'Gagal menghapus media.');
      setDeleteMediaError(parsed.message);
    } finally {
      setDeletingMedia(false);
    }
  };

  const isArchived = selectedVehicle?.isArchived ?? false;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0F172A] sm:text-3xl">
          Foto &amp; Video Unit
        </h1>

        <Link
          to="/admin/vehicles"
          className="inline-flex items-center justify-center gap-2 self-start rounded-sm border border-[#1E3A8A] bg-white px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white sm:self-auto"
        >
          <ArrowLeft className="h-4 w-4" />
          Daftar Unit
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="min-w-0 rounded-md border border-[#E2E8F0] bg-white lg:col-span-4">
          <div className="space-y-2.5 border-b border-[#E2E8F0] p-4">
            <div className="font-display text-base font-bold uppercase text-[#1E3A8A]">
              Pilih Unit
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari unit..."
                className="w-full rounded-sm border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                aria-label="Filter status unit"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as VehicleStatus | '')
                }
                className="min-w-0 flex-1 rounded-sm border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A] outline-none focus:border-[#1E3A8A]"
              >
                <option value="">Semua Status</option>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="BOOKING">BOOKING</option>
                <option value="DRAFT">DRAFT</option>
                <option value="SOLD">SOLD</option>
              </select>

              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-[#334155]">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(e) => setIncludeArchived(e.target.checked)}
                  className="h-3.5 w-3.5 rounded-sm border-slate-300 text-[#1E3A8A]"
                />
                Arsip
              </label>
            </div>
          </div>

          <div className="max-h-[300px] divide-y divide-[#E2E8F0] overflow-y-auto lg:max-h-[680px]">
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
                <EmptyState title="Unit tidak ditemukan" />
              </div>
            )}

            {!listLoading &&
              !listError &&
              vehicleList.map((item) => {
                const isSelected = item.id === selectedVehicleId;
                const mediaCount = item.mediaCount ?? item.media?.length ?? 0;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectVehicle(item.id)}
                    className={`flex w-full items-center gap-3 border-l-4 px-4 py-3 text-left transition-colors ${
                      isSelected
                        ? 'border-l-[#EA580C] bg-blue-50/50'
                        : 'border-l-transparent hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {item.primaryImageUrl ? (
                      <img
                        src={item.primaryImageUrl}
                        alt={item.name}
                        className="h-11 w-14 shrink-0 rounded-sm border border-[#E2E8F0] object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] text-slate-400">
                        <Car className="h-4 w-4" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-[#0F172A]">
                        {item.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] tabular-nums text-slate-500">
                        <span>{item.year}</span>
                        <span>•</span>
                        <span>{mediaCount} media</span>
                      </div>
                      <div className="mt-1 flex items-center gap-1.5">
                        <StatusBadge status={item.status} sharp />
                        {item.isArchived && <StatusBadge status="ARCHIVED" sharp />}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-8">
          {!selectedVehicleId && (
            <EmptyState
              icon={<ImageIcon className="h-6 w-6" />}
              title="Pilih unit dari daftar unit terlebih dahulu"
            />
          )}

          {selectedVehicleId && detailLoading && (
            <LoadingState message="Memuat media unit..." />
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
              <div className="flex flex-col gap-2 rounded-md border border-[#E2E8F0] bg-white px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold uppercase text-[#0F172A] sm:text-xl">
                      {selectedVehicle.name}
                    </h2>
                    <StatusBadge status={selectedVehicle.status} size="md" sharp />
                    {isArchived && <StatusBadge status="ARCHIVED" size="md" sharp />}
                  </div>
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-slate-500">
                    {orderedImages.length} Foto • {orderedVideos.length} Video
                  </p>
                </div>
              </div>

              {actionSuccess && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-emerald-300 border-l-4 border-l-[#15803D] bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-950">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>{actionSuccess}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActionSuccess(null)}
                    className="font-bold text-[#15803D] hover:underline"
                  >
                    Tutup
                  </button>
                </div>
              )}

              {actionError && (
                <ErrorAlert
                  message={actionError}
                  code={actionErrorCode}
                  onDismiss={() => {
                    setActionError(null);
                    setActionErrorCode(undefined);
                  }}
                />
              )}

              <div className="rounded-md border border-[#E2E8F0] bg-white p-4 sm:p-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-display text-lg font-bold uppercase text-[#1E3A8A]">
                      Unggah Foto Unit
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Format JPG/PNG/WebP, maksimal 4 MB per foto (maksimal 10 file)
                    </p>
                  </div>

                  <label
                    className={`inline-flex cursor-pointer items-center justify-center gap-2 self-start rounded-sm border px-4 py-2 text-xs font-bold uppercase tracking-wider sm:self-auto ${
                      isArchived || uploading
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                        : 'border-[#1E3A8A] bg-white text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white'
                    }`}
                  >
                    <Upload className="h-4 w-4" />
                    <span>Pilih Foto</span>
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
                  <div className="mt-4 space-y-4 rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                      {pendingUploads.map((item) => (
                        <div
                          key={item.id}
                          className="relative overflow-hidden rounded-sm border border-[#E2E8F0] bg-white"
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
                            className="absolute right-1 top-1 rounded-sm bg-[#0F172A]/80 p-1 text-white hover:bg-rose-600"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={clearPendingUploads}
                        disabled={uploading}
                        className="rounded-sm border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-100"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUploadImages()}
                        disabled={uploading || isArchived}
                        className="inline-flex items-center gap-1.5 rounded-sm bg-[#EA580C] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:opacity-60"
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
                )}
              </div>

              {hasOrderChanges && (
                <div className="flex flex-col gap-3 rounded-sm border border-orange-300 border-l-4 border-l-[#EA580C] bg-orange-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="text-xs font-semibold text-[#0F172A]">
                    Urutan foto/video diubah. Simpan perubahan urutan?
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetOrder}
                      disabled={savingOrder}
                      className="rounded-sm border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-slate-50"
                    >
                      Batalkan
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveOrder()}
                      disabled={savingOrder || isArchived}
                      className="inline-flex items-center gap-1.5 rounded-sm bg-[#EA580C] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:opacity-60"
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

              <div className="rounded-md border border-[#E2E8F0] bg-white p-4 sm:p-6">
                <h3 className="font-display text-lg font-bold uppercase text-[#1E3A8A]">
                  Galeri Foto ({orderedImages.length})
                </h3>

                {orderedImages.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      icon={<ImageIcon className="h-5 w-5" />}
                      title="Belum ada foto"
                    />
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {orderedImages.map((img, index) => {
                      const isSettingPrimary = settingPrimaryId === img.id;
                      return (
                        <div
                          key={img.id}
                          className={`overflow-hidden rounded-sm border bg-white ${
                            img.isPrimary
                              ? 'border-[#EA580C] ring-1 ring-[#EA580C]'
                              : 'border-[#E2E8F0]'
                          }`}
                        >
                          <div className="relative h-44 bg-slate-100">
                            <img
                              src={img.url}
                              alt={`${selectedVehicle.name} #${index + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute left-2 top-2 flex items-center gap-1.5">
                              <span className="rounded-sm bg-[#0F172A]/85 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                                #{index + 1}
                              </span>
                              {img.isPrimary && (
                                <span className="inline-flex items-center gap-1 rounded-sm bg-[#EA580C] px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                                  <Star className="h-3 w-3 fill-white" />
                                  UTAMA
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={isArchived || index === 0}
                                onClick={() =>
                                  setOrderedImages((prev) =>
                                    moveArrayItem(prev, index, index - 1),
                                  )
                                }
                                title="Geser kiri"
                                className="rounded-sm border border-slate-300 bg-white p-1 text-slate-600 hover:border-[#1E3A8A] disabled:opacity-40"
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
                                    moveArrayItem(prev, index, index + 1),
                                  )
                                }
                                title="Geser kanan"
                                className="rounded-sm border border-slate-300 bg-white p-1 text-slate-600 hover:border-[#1E3A8A] disabled:opacity-40"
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
                                  className="inline-flex items-center gap-1 rounded-sm border border-[#1E3A8A] bg-white px-2 py-1 text-[11px] font-bold text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white disabled:opacity-50"
                                >
                                  {isSettingPrimary ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Star className="h-3 w-3" />
                                  )}
                                  Jadikan Utama
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteMediaError(null);
                                  setDeleteMediaTarget(img);
                                }}
                                title="Hapus Foto"
                                className="rounded-sm border border-rose-300 bg-white p-1 text-rose-600 hover:bg-rose-50"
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

              <div className="rounded-md border border-[#E2E8F0] bg-white p-4 sm:p-6">
                <h3 className="font-display text-lg font-bold uppercase text-[#1E3A8A]">
                  Video Unit ({orderedVideos.length})
                </h3>

                <form
                  onSubmit={(e) => void handleAddVideo(e)}
                  className="mt-4 space-y-3"
                >
                  <VideoDropzone
                    file={pendingVideoFile}
                    disabled={isArchived || addingVideo}
                    onFileChange={setPendingVideoFile}
                  />
                  {pendingVideoFile && (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isArchived || addingVideo}
                        className="inline-flex items-center gap-1.5 rounded-sm bg-[#EA580C] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#C2410C] disabled:opacity-50"
                      >
                        {addingVideo ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Upload className="h-3.5 w-3.5" />
                        )}
                        {addingVideo ? 'Mengunggah Video...' : 'Unggah Video'}
                      </button>
                    </div>
                  )}
                </form>

                {orderedVideos.length > 0 && (
                  <div className="mt-4 divide-y divide-[#E2E8F0] rounded-sm border border-[#E2E8F0]">
                    {orderedVideos.map((vid, idx) => {
                      const isEditing = editingVideoId === vid.id;
                      return (
                        <div
                          key={vid.id}
                          className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span className="shrink-0 rounded-sm bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1E3A8A]">
                              V#{idx + 1}
                            </span>

                            {isEditing ? (
                              <input
                                type="url"
                                value={editingVideoUrl}
                                onChange={(e) => setEditingVideoUrl(e.target.value)}
                                className="min-w-0 flex-1 rounded-sm border border-[#1E3A8A] bg-white px-3 py-1.5 text-xs text-[#0F172A] outline-none"
                              />
                            ) : (
                              <a
                                href={vid.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex min-w-0 items-center gap-1.5 truncate font-mono text-xs text-[#334155] hover:text-[#1E3A8A]"
                              >
                                <span className="truncate">{vid.url}</span>
                                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              </a>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center justify-end gap-1.5">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  disabled={savingVideoEdit}
                                  onClick={() => void handleSaveVideoEdit(vid.id)}
                                  className="inline-flex items-center gap-1 rounded-sm bg-[#15803D] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#166534]"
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
                                  className="rounded-sm border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#334155]"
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
                                      moveArrayItem(prev, idx, idx - 1),
                                    )
                                  }
                                  className="rounded-sm border border-slate-200 p-1 text-slate-600 hover:border-[#1E3A8A] disabled:opacity-40"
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
                                      moveArrayItem(prev, idx, idx + 1),
                                    )
                                  }
                                  className="rounded-sm border border-slate-200 p-1 text-slate-600 hover:border-[#1E3A8A] disabled:opacity-40"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingVideoId(vid.id);
                                    setEditingVideoUrl(vid.url);
                                  }}
                                  className="rounded-sm border border-slate-200 p-1 text-slate-600 hover:border-[#1E3A8A]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteMediaError(null);
                                    setDeleteMediaTarget(vid);
                                  }}
                                  className="rounded-sm border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"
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

      <ConfirmDialog
        isOpen={deleteMediaTarget !== null}
        onClose={() => setDeleteMediaTarget(null)}
        onConfirm={handleConfirmDeleteMedia}
        title={
          deleteMediaTarget?.type === 'VIDEO' ? 'Hapus Video' : 'Hapus Foto'
        }
        variant="danger"
        loading={deletingMedia}
        errorMessage={deleteMediaError}
        confirmLabel="Hapus"
        description={
          deleteMediaTarget ? (
            <p>Yakin ingin menghapus media {deleteMediaTarget.type} ini?</p>
          ) : null
        }
      />
    </div>
  );
}
