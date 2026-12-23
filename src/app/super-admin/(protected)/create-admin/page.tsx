"use client";

import { api } from "@/lib/api/super-admin/client";
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  PasswordInput,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import {
  IconAlertTriangle,
  IconEdit,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { FormEvent, useCallback, useEffect, useState } from "react";

type Admin = {
  uid: string;
  name: string;
  email: string;
  type: "ADMIN" | "SUPER_ADMIN";
  status: "ACTIVE" | "INACTIVE";
  created_at: string;
  deleted_at: string | null;
};
type AdminForm = {
  name: string;
  email: string;
  password: string;
  status: "ACTIVE" | "INACTIVE";
};
const emptyForm: AdminForm = {
  name: "",
  email: "",
  password: "",
  status: "ACTIVE",
};

function dateLabel(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function CreateAdminPage() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [adminToDelete, setAdminToDelete] = useState<Admin | null>(null);
  const [form, setForm] = useState<AdminForm>(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchAdmins = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      const response = await api.get<Admin[]>("/admin/auth/list-admin");
      setAdmins(response.data ?? []);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to load administrators.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAdmins();
  }, [fetchAdmins]);

  function openCreateModal() {
    setEditingAdmin(null);
    setForm(emptyForm);
    setErrorMessage("");
    setIsFormOpen(true);
  }
  function openEditModal(admin: Admin) {
    setEditingAdmin(admin);
    setForm({
      name: admin.name,
      email: admin.email,
      password: "",
      status: admin.status,
    });
    setErrorMessage("");
    setIsFormOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      if (editingAdmin) {
        await api.patch(`/admin/auth/admin/${editingAdmin.uid}`, {
          name: form.name.trim(),
          email: form.email.trim(),
          status: form.status,
          ...(form.password ? { password: form.password } : {}),
        });
        setSuccessMessage("Admin updated successfully.");
      } else {
        await api.post("/admin/auth/signup", {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        });
        setSuccessMessage("Admin created successfully.");
      }
      setIsFormOpen(false);
      await fetchAdmins();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to save the administrator.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!adminToDelete) return;
    setIsDeleting(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      await api.delete(`/admin/auth/admin/${adminToDelete.uid}`);
      setAdminToDelete(null);
      setSuccessMessage("Admin deleted successfully.");
      await fetchAdmins();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete the administrator.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-10xl">
      <Group justify="space-between" align="flex-start" gap="md">
        <div></div>
        <Button leftSection={<IconPlus size={16} />} onClick={openCreateModal}>
          Create admin
        </Button>
      </Group>
      {errorMessage && (
        <Alert color="red" icon={<IconAlertTriangle size={16} />} mt="lg">
          {errorMessage}
        </Alert>
      )}
      {successMessage && (
        <Alert color="green" mt="lg">
          {successMessage}
        </Alert>
      )}
      <Card withBorder radius="md" mt="xl" p={{ base: "sm", sm: "lg" }}>
        {isLoading ? (
          <Group justify="center" py="xl">
            <Loader size="sm" />
          </Group>
        ) : (
          <Table.ScrollContainer minWidth={760}>
            <Table highlightOnHover verticalSpacing="sm">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Name</Table.Th>
                  <Table.Th>Email</Table.Th>
                  <Table.Th>Role</Table.Th>
                  <Table.Th>Status</Table.Th>
                  <Table.Th>Created</Table.Th>
                  <Table.Th>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {admins.length === 0 ? (
                  <Table.Tr>
                    <Table.Td colSpan={6}>
                      <Text c="dimmed" ta="center" py="md">
                        No administrators found.
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ) : (
                  admins.map((admin) => {
                    const canManage =
                      admin.type === "ADMIN" && admin.deleted_at === null;
                    return (
                      <Table.Tr key={admin.uid}>
                        <Table.Td>{admin.name}</Table.Td>
                        <Table.Td>{admin.email}</Table.Td>
                        <Table.Td>
                          <Badge variant="light">{admin.type}</Badge>
                        </Table.Td>
                        <Table.Td>
                          <Badge
                            color={admin.status === "ACTIVE" ? "green" : "gray"}
                            variant="light"
                          >
                            {admin.deleted_at ? "DELETED" : admin.status}
                          </Badge>
                        </Table.Td>
                        <Table.Td>{dateLabel(admin.created_at)}</Table.Td>
                        <Table.Td>
                          {canManage ? (
                            <Group gap="xs" wrap="nowrap">
                              <ActionIcon
                                variant="subtle"
                                aria-label={`Edit ${admin.name}`}
                                onClick={() => openEditModal(admin)}
                              >
                                <IconEdit size={18} />
                              </ActionIcon>
                              <ActionIcon
                                color="red"
                                variant="subtle"
                                aria-label={`Delete ${admin.name}`}
                                onClick={() => setAdminToDelete(admin)}
                              >
                                <IconTrash size={18} />
                              </ActionIcon>
                            </Group>
                          ) : (
                            <Text c="dimmed" size="sm">
                              —
                            </Text>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    );
                  })
                )}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Card>
      <Modal
        opened={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={editingAdmin ? "Edit admin" : "Create admin"}
        centered
      >
        <form onSubmit={handleSubmit}>
          <Stack gap="md">
            <TextInput
              label="Name"
              placeholder="Jane Doe"
              autoComplete="name"
              required
              maxLength={100}
              value={form.name}
              onChange={(event) => {
                const name = event.currentTarget.value;
                setForm((current) => ({
                  ...current,
                  name,
                }));
              }}
            />
            <TextInput
              label="Email"
              placeholder="admin@example.com"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={form.email}
              onChange={(event) => {
                const email = event.currentTarget.value;
                setForm((current) => ({
                  ...current,
                  email,
                }));
              }}
            />
            <PasswordInput
              label="Password"
              placeholder={
                editingAdmin
                  ? "Leave blank to keep the current password"
                  : "Create a password"
              }
              autoComplete="new-password"
              required={!editingAdmin}
              minLength={4}
              maxLength={72}
              value={form.password}
              onChange={(event) => {
                const password = event.currentTarget.value;
                setForm((current) => ({
                  ...current,
                  password,
                }));
              }}
            />
            {editingAdmin && (
              <Select
                label="Status"
                data={["ACTIVE", "INACTIVE"]}
                value={form.status}
                allowDeselect={false}
                onChange={(value) =>
                  setForm((current) => ({
                    ...current,
                    status: value === "INACTIVE" ? "INACTIVE" : "ACTIVE",
                  }))
                }
              />
            )}
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setIsFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {editingAdmin ? "Save changes" : "Create admin"}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
      <Modal
        opened={adminToDelete !== null}
        onClose={() => setAdminToDelete(null)}
        title="Delete admin"
        centered
      >
        <Stack>
          <Text>
            Delete {adminToDelete?.name}? Their access will be revoked
            immediately.
          </Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setAdminToDelete(null)}>
              Cancel
            </Button>
            <Button color="red" loading={isDeleting} onClick={handleDelete}>
              Delete admin
            </Button>
          </Group>
        </Stack>
      </Modal>
    </div>
  );
}
