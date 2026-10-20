import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Table,
  Upload,
  Button,
  Input,
  Space,
  Typography,
  Tag,
  Popconfirm,
  Tooltip,
  message,
  Skeleton,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { UploadProps } from 'antd';
import {
  InboxOutlined,
  DownloadOutlined,
  DeleteOutlined,
  SearchOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FilePptOutlined,
  FileImageOutlined,
  FileZipOutlined,
  FileTextOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { documentService } from '../../../services/document.service';
import type { ProjectFile } from '../../../types/document';
import { useAuth } from '../../../hooks/use-auth';
import { UserRole } from '../../../types/auth';
import { ProjectMemberRole, type ProjectMember } from '../../../types/project';
import { UserAvatar } from '../../common/user-avatar';

const { Title, Text } = Typography;
const { Dragger } = Upload;

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20MB

interface ProjectDocumentsTabProps {
  projectId: number;
  projectManagerId: number;
  members: ProjectMember[];
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const getFileIcon = (fileName: string, mimeType: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf' || mimeType.includes('pdf')) {
    return <FilePdfOutlined style={{ fontSize: 24, color: '#ef4444' }} />;
  }
  if (['doc', 'docx'].includes(ext) || mimeType.includes('word')) {
    return <FileWordOutlined style={{ fontSize: 24, color: '#2563eb' }} />;
  }
  if (
    ['xls', 'xlsx', 'csv'].includes(ext) ||
    mimeType.includes('excel') ||
    mimeType.includes('spreadsheet')
  ) {
    return <FileExcelOutlined style={{ fontSize: 24, color: '#16a34a' }} />;
  }
  if (['ppt', 'pptx'].includes(ext) || mimeType.includes('presentation')) {
    return <FilePptOutlined style={{ fontSize: 24, color: '#ea580c' }} />;
  }
  if (
    ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext) ||
    mimeType.startsWith('image/')
  ) {
    return <FileImageOutlined style={{ fontSize: 24, color: '#8b5cf6' }} />;
  }
  if (
    ['zip', 'rar', '7z', 'tar', 'gz'].includes(ext) ||
    mimeType.includes('zip') ||
    mimeType.includes('compressed')
  ) {
    return <FileZipOutlined style={{ fontSize: 24, color: '#d97706' }} />;
  }
  return <FileTextOutlined style={{ fontSize: 24, color: '#64748b' }} />;
};

export const ProjectDocumentsTab: React.FC<ProjectDocumentsTabProps> = ({
  projectId,
  projectManagerId,
  members,
}) => {
  const { user, role } = useAuth();
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState('');
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  // Phân quyền
  const isManagerOrAdmin = role === UserRole.ADMIN || projectManagerId === user?.id;
  const isLead = useMemo(() => {
    return members.some(
      (m) => m.userId === user?.id && m.roleInProject === ProjectMemberRole.LEAD,
    );
  }, [members, user]);

  const canDeleteAnyFile = isManagerOrAdmin || isLead;

  const fetchFiles = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const res = await documentService.getProjectFiles(projectId);
      setFiles(res.data);
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Không thể tải danh sách tài liệu dự án';
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const handleDownload = async (fileRecord: ProjectFile) => {
    try {
      setDownloadingId(fileRecord.id);
      await documentService.downloadProjectFile(
        projectId,
        fileRecord.id,
        fileRecord.fileName,
      );
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Tải tệp tin thất bại';
      message.error(errorMsg);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (fileId: number) => {
    try {
      await documentService.deleteProjectFile(projectId, fileId);
      message.success('Đã xóa tệp tài liệu thành công');
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Không thể xóa tệp tài liệu';
      message.error(errorMsg);
    }
  };

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    showUploadList: false,
    disabled: uploading,
    beforeUpload: (file) => {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        message.error('Kích thước tệp vượt quá 20MB cho phép!');
        return Upload.LIST_IGNORE;
      }
      return true;
    },
    customRequest: async (options) => {
      const { file, onSuccess, onError } = options;
      setUploading(true);
      try {
        const res = await documentService.uploadProjectFile(
          projectId,
          file as File,
        );
        message.success(`Đã tải lên tệp "${(file as File).name}" thành công`);
        setFiles((prev) => [res.data, ...prev]);
        onSuccess?.(res.data);
      } catch (err: unknown) {
        const errorMsg =
          (err as { response?: { data?: { message?: string } } })?.response
            ?.data?.message || 'Tải lên tài liệu thất bại';
        message.error(errorMsg);
        onError?.(err as Error);
      } finally {
        setUploading(false);
      }
    },
  };

  const filteredFiles = useMemo(() => {
    if (!search.trim()) return files;
    const query = search.trim().toLowerCase();
    return files.filter((f) => f.fileName.toLowerCase().includes(query));
  }, [files, search]);

  const columns: ColumnsType<ProjectFile> = [
    {
      title: 'Tên Tài Liệu',
      key: 'fileName',
      render: (_, record: ProjectFile) => {
        const ext = record.fileName.split('.').pop()?.toUpperCase() || 'FILE';
        return (
          <Space align="center" size={12}>
            {getFileIcon(record.fileName, record.mimeType)}
            <div>
              <Tooltip title={record.fileName}>
                <Text
                  strong
                  style={{
                    fontSize: 14,
                    color: '#0f172a',
                    maxWidth: 320,
                    display: 'block',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {record.fileName}
                </Text>
              </Tooltip>
              <Tag
                style={{
                  fontSize: 11,
                  borderRadius: 4,
                  marginTop: 2,
                  color: '#64748b',
                  backgroundColor: '#f1f5f9',
                  borderColor: '#e2e8f0',
                }}
              >
                {ext}
              </Tag>
            </div>
          </Space>
        );
      },
    },
    {
      title: 'Dung Lượng',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 130,
      render: (size: number) => (
        <Text style={{ fontSize: 13, color: '#475569' }}>
          {formatFileSize(size)}
        </Text>
      ),
    },
    {
      title: 'Người Tải Lên',
      key: 'uploader',
      width: 240,
      render: (_, record: ProjectFile) =>
        record.uploader ? (
          <UserAvatar
            fullName={record.uploader.fullName}
            avatarUrl={record.uploader.avatarUrl}
            subtitle={record.uploader.email}
            role={record.uploader.role}
            size="small"
          />
        ) : (
          <Text type="secondary">ID #{record.uploadedBy}</Text>
        ),
    },
    {
      title: 'Thời Gian Tải Lên',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (createdAt: string) => (
        <Text style={{ fontSize: 13, color: '#64748b' }}>
          {dayjs(createdAt).format('DD/MM/YYYY HH:mm')}
        </Text>
      ),
    },
    {
      title: 'Thao Tác',
      key: 'actions',
      width: 130,
      align: 'right',
      render: (_, record: ProjectFile) => {
        const canDelete =
          canDeleteAnyFile || record.uploadedBy === user?.id;

        return (
          <Space size={4}>
            <Tooltip title="Tải xuống tệp gốc">
              <Button
                type="text"
                size="small"
                icon={<DownloadOutlined />}
                loading={downloadingId === record.id}
                onClick={() => handleDownload(record)}
              />
            </Tooltip>

            {canDelete && (
              <Tooltip title="Xóa tài liệu">
                <Popconfirm
                  title="Xác nhận xóa tài liệu"
                  description="Bạn có chắc chắn muốn xóa tệp tài liệu này khỏi dự án?"
                  onConfirm={() => handleDelete(record.id)}
                  okText="Xóa"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                >
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                  />
                </Popconfirm>
              </Tooltip>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div style={{ marginTop: 8 }}>
      {/* Upload Dragger Section */}
      <div style={{ marginBottom: 24 }}>
        <Dragger {...uploadProps} style={{ padding: '20px 16px', background: '#fafafa', borderRadius: 8 }}>
          <p className="ant-upload-drag-icon" style={{ marginBottom: 12 }}>
            <InboxOutlined style={{ fontSize: 40, color: '#3b82f6' }} />
          </p>
          <Title level={5} style={{ margin: '0 0 6px 0', color: '#1e293b' }}>
            Kéo thả tệp tin vào đây hoặc nhấn để duyệt tài liệu
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Hỗ trợ tài liệu PDF, Office (Word, Excel, PowerPoint), hình ảnh và file nén ZIP/RAR. Dung lượng tối đa 20MB.
          </Text>
        </Dragger>
      </div>

      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <Title level={5} style={{ margin: 0, color: '#0f172a' }}>
            Danh Mục Tài Liệu ({filteredFiles.length})
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Quản lý các tài liệu đính kèm, đặc tả và hồ sơ kỹ thuật của dự án.
          </Text>
        </div>

        <Input
          placeholder="Tìm kiếm tài liệu theo tên..."
          prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
          allowClear
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: 260 }}
        />
      </div>

      {/* File Table */}
      {loading ? (
        <Skeleton active paragraph={{ rows: 6 }} />
      ) : (
        <Table
          columns={columns}
          dataSource={filteredFiles}
          rowKey="id"
          pagination={
            filteredFiles.length > 10
              ? { pageSize: 10, showSizeChanger: false }
              : false
          }
          scroll={{ x: 800 }}
        />
      )}
    </div>
  );
};
