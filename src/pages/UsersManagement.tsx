import { useState } from 'react';
import { Table, Button, Input, Modal, Form, Space, Tag, Avatar, Typography, Select, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, UserOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  useUsers,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from '../lib/hooks/useUsers';
import { useRoles } from '../lib/hooks/useRoles';
import { useTranslation } from 'react-i18next';
import { currentLocale } from '../i18n';

const { Title, Text } = Typography;

interface UserFormData {
  username: string;
  email: string;
  password: string;
  noms: string;
  prenoms: string;
  contact_1: string;
  addresse: string;
  roles: number[];
}

interface User {
  code: number;
  username: string;
  email?: string;
  noms?: string;
  prenoms?: string;
  contact_1?: string;
  addresse?: string;
  date_creation: string;
  roles?: Array<{ code: number; libelle: string }>;
}

export function UsersManagement() {
  const { t } = useTranslation();
  const { data: users, isLoading } = useUsers();
  const { data: roles } = useRoles();
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();

  // The API returns users with string dates; the shared `User` type uses Date.
  const filteredUsers = (users as unknown as User[] | undefined)?.filter(
    (user: User) =>
      user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.noms?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.prenoms?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenModal = (user?: User) => {
    if (user) {
      setEditingUser(user);
      form.setFieldsValue({
        username: user.username,
        email: user.email || '',
        noms: user.noms || '',
        prenoms: user.prenoms || '',
        contact_1: user.contact_1 || '',
        addresse: user.addresse || '',
        roles: user.roles?.map((role) => role.code) || [],
      });
    } else {
      setEditingUser(null);
      form.resetFields();
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    form.resetFields();
  };

  const handleSubmit = async (values: UserFormData) => {
    try {
      // Prepare the data with roleIds
      const userData = {
        username: values.username,
        email: values.email || undefined,
        password: values.password || undefined,
        noms: values.noms,
        prenoms: values.prenoms,
        contact_1: values.contact_1,
        addresse: values.addresse,
        roleIds: values.roles,
      };

      if (editingUser) {
        // Update existing user
        await updateUser.mutateAsync({
          id: editingUser.code,
          data: userData,
        });
        message.success(t('users.updated'));
      } else {
        // Create new user
        await createUser.mutateAsync({ ...userData, password: values.password });
        message.success(t('users.created'));
      }
      handleCloseModal();
    } catch (error: any) {
      message.error(
        error.response?.data?.message || t('common.error')
      );
    }
  };

  const handleDelete = (user: User) => {
    Modal.confirm({
      title: t('common.confirmDeleteTitle'),
      content: t('users.deleteConfirm', { name: user.username }),
      okText: t('common.deleteOk'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      async onOk() {
        try {
          await deleteUser.mutateAsync(user.code);
          message.success(t('users.deleted'));
        } catch (error: any) {
          message.error(
            error.response?.data?.message || t('users.deleteError')
          );
        }
      },
    });
  };

  const columns: ColumnsType<User> = [
    {
      title: t('users.cols.user'),
      dataIndex: 'username',
      key: 'username',
      render: (username: string) => (
        <Space>
          <Avatar style={{ backgroundColor: '#6366f1' }} icon={<UserOutlined />} />
          <Text strong>{username}</Text>
        </Space>
      ),
    },
    {
      title: t('users.cols.fullName'),
      key: 'fullname',
      render: (_, record) => `${record.prenoms || ''} ${record.noms || ''}`.trim() || '-',
    },
    {
      title: t('users.cols.email'),
      dataIndex: 'email',
      key: 'email',
      render: (email: string) => email || '-',
    },
    {
      title: t('users.cols.contact'),
      dataIndex: 'contact_1',
      key: 'contact_1',
      render: (contact: string) => contact || '-',
    },
    {
      title: t('users.cols.roles'),
      dataIndex: 'roles',
      key: 'roles',
      render: (roles: Array<{ code: number; libelle: string }>) => (
        <>
          {roles && roles.length > 0 ? (
            roles.map((role) => (
              <Tag color="blue" key={role.code}>
                {role.libelle}
              </Tag>
            ))
          ) : (
            <Text type="secondary">{t('users.noRole')}</Text>
          )}
        </>
      ),
    },
    {
      title: t('users.cols.createdAt'),
      dataIndex: 'date_creation',
      key: 'date_creation',
      render: (date: string) => new Date(date).toLocaleDateString(currentLocale()),
    },
    {
      title: t('common.actions'),
      key: 'actions',
      align: 'right',
      render: (_, record) => (
        <Space>
          <Button
            type="text"
            icon={<EditOutlined />}
            onClick={() => handleOpenModal(record)}
          />
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            onClick={() => handleDelete(record)}
          />
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Title level={2} style={{ margin: 0 }}>
            {t('users.title')}
          </Title>
          <Text type="secondary">{t('users.subtitle')}</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => handleOpenModal()}>
          {t('users.new')}
        </Button>
      </div>

      {/* Search */}
      <Input
        size="large"
        placeholder={t('users.searchPlaceholder')}
        prefix={<SearchOutlined />}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{ maxWidth: 500 }}
      />

      {/* Users Table */}
      <Table
        columns={columns}
        dataSource={filteredUsers}
        rowKey="code"
        loading={isLoading}
        pagination={{
          pageSize: 10,
          showSizeChanger: true,
          showTotal: (total) => t('users.total', { count: total }),
        }}
      />

      {/* Create/Edit Modal */}
      <Modal
        title={editingUser ? t('users.edit') : t('users.new')}
        open={isModalOpen}
        onCancel={handleCloseModal}
        footer={null}
        width={700}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          autoComplete="off"
        >
          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              label={t('users.fields.username')}
              name="username"
              rules={[{ required: true, message: t('users.rules.username') }]}
            >
              <Input />
            </Form.Item>

            <Form.Item
              label={editingUser ? t('users.fields.newPassword') : t('users.fields.password')}
              name="password"
              rules={
                editingUser
                  ? []
                  : [{ required: true, message: t('users.rules.password') }]
              }
            >
              <Input.Password />
            </Form.Item>

            <Form.Item
              label={t('users.fields.email')}
              name="email"
              rules={[{ type: 'email', message: t('users.rules.email') }]}
            >
              <Input placeholder={t('users.emailPlaceholder')} />
            </Form.Item>

            <Form.Item label={t('users.fields.lastName')} name="noms">
              <Input />
            </Form.Item>

            <Form.Item label={t('users.fields.firstName')} name="prenoms">
              <Input />
            </Form.Item>

            <Form.Item label={t('users.fields.contact')} name="contact_1">
              <Input placeholder="+237..." />
            </Form.Item>

            <Form.Item label={t('users.fields.address')} name="addresse">
              <Input />
            </Form.Item>
          </div>

          <Form.Item
            label={t('users.fields.roles')}
            name="roles"
            rules={[{ required: true, message: t('users.rules.roles') }]}
          >
            <Select
              mode="multiple"
              placeholder={t('users.rolesPlaceholder')}
              options={roles?.map((role) => ({
                label: role.libelle,
                value: role.code,
              }))}
              loading={!roles}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
              <Button onClick={handleCloseModal}>{t('common.cancel')}</Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={createUser.isPending || updateUser.isPending}
              >
                {editingUser ? t('common.edit') : t('common.create')}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
