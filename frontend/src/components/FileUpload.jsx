import React, { useState } from 'react';
import { Upload, message, Typography, Space } from 'antd';
import { motion } from 'framer-motion';
import axios from 'axios';

const { Dragger } = Upload;
const { Title, Text } = Typography;

const FileUpload = ({ onFileUploaded }) => {
  const [uploading, setUploading] = useState(false);
  const [fileInfo, setFileInfo] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const handleUpload = async (file) => {
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await axios.post('http://localhost:8000/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      message.success('文件上传成功！');
      setFileInfo(response.data);
      onFileUploaded(response.data);
    } catch (error) {
      message.error('文件上传失败：' + (error.response?.data?.detail || error.message));
    } finally {
      setUploading(false);
    }

    return false;
  };

  const uploadProps = {
    name: 'file',
    multiple: false,
    accept: '.xlsx,.xls,.csv',
    beforeUpload: handleUpload,
    showUploadList: false,
    onDragEnter: () => setDragActive(true),
    onDragLeave: () => setDragActive(false),
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="card-elevated" style={{ padding: '24px' }}>
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <div>
            <Title level={4} style={{ 
              fontFamily: "'Playfair Display', Georgia, serif",
              color: '#333333',
              margin: 0,
              fontSize: 20,
            }}>
              数据源
            </Title>
            <Text style={{ color: '#666666', fontSize: 12, letterSpacing: '0.5px' }}>
              支持 Excel (.xlsx, .xls) 和 CSV 文件
            </Text>
          </div>

          <Dragger 
            {...uploadProps} 
            disabled={uploading}
            style={{
              background: dragActive 
                ? 'rgba(24, 144, 255, 0.05)' 
                : '#fafafa',
              border: dragActive 
                ? '2px dashed #1890ff' 
                : '2px dashed #d9d9d9',
              borderRadius: '12px',
              padding: '32px 20px',
              transition: 'all 0.3s ease',
            }}
          >
            <motion.div
              animate={uploading ? { rotate: 360 } : { rotate: 0 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
              style={{ marginBottom: 16 }}
            >
              <svg 
                width="48" 
                height="48" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke={uploading ? '#1890ff' : '#999999'} 
                strokeWidth="1.5" 
                strokeLinecap="round" 
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </motion.div>
            <p style={{ 
              color: '#333333', 
              fontSize: 14, 
              fontWeight: 500,
              margin: '0 0 8px 0',
            }}>
              {uploading ? '正在上传...' : '拖拽文件到此处'}
            </p>
            <p style={{ 
              color: '#666666', 
              fontSize: 12,
              margin: 0,
            }}>
              或点击选择文件
            </p>
          </Dragger>

          {fileInfo && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                background: 'linear-gradient(135deg, rgba(82, 196, 26, 0.05) 0%, rgba(82, 196, 26, 0.02) 100%)',
                border: '1px solid rgba(82, 196, 26, 0.2)',
                borderRadius: '12px',
                padding: '16px',
              }}
            >
              <Space direction="vertical" size="small" style={{ width: '100%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{
                    width: 8,
                    height: 8,
                    background: '#4ade80',
                    borderRadius: '50%',
                    boxShadow: '0 0 10px rgba(74, 222, 128, 0.5)',
                  }} />
                  <Text style={{ color: '#52c41a', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px' }}>
                    已加载
                  </Text>
                </div>
                <div>
                  <Text style={{ color: '#666666', fontSize: 11, display: 'block', marginBottom: 4 }}>
                    文件名
                  </Text>
                  <Text style={{ color: '#333333', fontSize: 13 }}>
                    {fileInfo.filename}
                  </Text>
                </div>
                <div>
                  <Text style={{ color: '#666666', fontSize: 11, display: 'block', marginBottom: 4 }}>
                    数据列
                  </Text>
                  <Text style={{ color: '#333333', fontSize: 13 }}>
                    {fileInfo.columns.join(', ')}
                  </Text>
                </div>
                <div>
                  <Text style={{ color: '#666666', fontSize: 11, display: 'block', marginBottom: 4 }}>
                    数据行数
                  </Text>
                  <Text style={{ color: '#333333', fontSize: 13 }}>
                    {fileInfo.row_count.toLocaleString()} 行
                  </Text>
                </div>
              </Space>
            </motion.div>
          )}
        </Space>
      </div>
    </motion.div>
  );
};

export default FileUpload;