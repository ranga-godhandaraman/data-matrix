const API_BASE = '/api';

export async function uploadParquetFile(file) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to upload Parquet file');
  }
  return json.data;
}

export async function fetchFileMetadata(fileId) {
  const res = await fetch(`${API_BASE}/files/${fileId}/metadata`);
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to fetch file metadata');
  }
  return json.data;
}

export async function fetchFileData({
  fileId,
  page = 1,
  pageSize = 100,
  search = '',
  sortBy = '',
  sortOrder = 'asc',
  filters = null,
  columns = null,
}) {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    sort_order: sortOrder,
  });

  if (search && search.trim()) {
    params.append('search', search.trim());
  }

  if (sortBy) {
    params.append('sort_by', sortBy);
  }

  if (filters && Object.keys(filters).length > 0) {
    params.append('filters', JSON.stringify(filters));
  }

  if (Array.isArray(columns) && columns.length > 0) {
    params.append('columns', columns.join(','));
  }

  const res = await fetch(`${API_BASE}/files/${fileId}/data?${params.toString()}`);
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to fetch table data');
  }
  return json.data;
}

export async function fetchColumnStats(fileId, columnName) {
  const res = await fetch(`${API_BASE}/files/${fileId}/columns/${encodeURIComponent(columnName)}/stats`);
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to compute column statistics');
  }
  return json.data;
}

export async function fetchFileList() {
  const res = await fetch(`${API_BASE}/files`);
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to fetch files list');
  }
  return json.data;
}

export async function deleteFile(fileId) {
  const res = await fetch(`${API_BASE}/files/${fileId}`, { method: 'DELETE' });
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to delete file');
  }
  return json.data;
}

export async function heartbeatFile(fileId) {
  const res = await fetch(`${API_BASE}/files/${fileId}/heartbeat`);
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'File expired');
  }
  return json.data;
}

export async function fetchSession() {
  const res = await fetch(`${API_BASE}/files/session`);
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to fetch session');
  }
  return json.data;
}

export async function endSession() {
  const res = await fetch(`${API_BASE}/files/session`, { method: 'DELETE' });
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Failed to end session');
  }
  return json.data;
}

export function getExportUrl(
  fileId,
  format = 'csv',
  search = '',
  sortBy = '',
  sortOrder = 'asc',
  filters = null,
  columns = null,
) {
  const params = new URLSearchParams({
    format,
    sort_order: sortOrder,
  });

  if (search && search.trim()) {
    params.append('search', search.trim());
  }

  if (sortBy) {
    params.append('sort_by', sortBy);
  }

  if (filters && Object.keys(filters).length > 0) {
    params.append('filters', JSON.stringify(filters));
  }

  if (Array.isArray(columns) && columns.length > 0) {
    params.append('columns', columns.join(','));
  }

  return `${API_BASE}/files/${fileId}/export?${params.toString()}`;
}
