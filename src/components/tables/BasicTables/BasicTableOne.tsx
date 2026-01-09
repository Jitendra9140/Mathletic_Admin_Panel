import { useEffect, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../ui/table";
import {
  deleteUserbyAdmin,
  getAllUsers,
  blockUserByAdmin,
  unblockUserByAdmin,
} from "../../../api/auth.api.js";
import ConfirmDelete from "../../common/ConfirmDelete.js";
import ConfirmBlock from "../../common/ConfirmBlock.js";
import { useToast } from "../../../context/ToastContext.js";

/* ================= TYPES ================= */

interface User {
  id: string;
  username: string;
  email: string;
  gender: string;
  country: string;
  status: "active" | "blocked";
}

type ApiUser = {
  id?: string | number;
  _id?: string | number;
  username?: unknown;
  name?: unknown;
  email?: unknown;
  gender?: unknown;
  country?: unknown;
  accountStatus?: {
    state?: "active" | "blocked";
  };
};

/* ============== CONSTANTS ============== */

const ROWS_PER_PAGE = 10;

/* ============== COMPONENT ============== */

export default function BasicTableOne() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [deleteUserId, setDeleteUserId] = useState<string | null>(null);
  const [blockUserId, setBlockUserId] = useState<string | null>(null);
  const [blockAction, setBlockAction] = useState<"block" | "unblock">("block");

  const [hoveredButton, setHoveredButton] = useState<string | null>(null);

  const { showToast } = useToast();

  /* ============== FETCH USERS ============== */

  const fetchUsers = async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getAllUsers();

      let list: ApiUser[] = [];

      if (Array.isArray(data)) {
        list = data as ApiUser[];
      } else if (data && typeof data === "object") {
        const obj = data as { users?: ApiUser[]; data?: ApiUser[] };
        list = obj.users ?? obj.data ?? [];
      }

      const mappedUsers: User[] = list.map((u, idx) => ({
        id: String(u.id ?? u._id ?? idx),
        username: String(u.username ?? u.name ?? "").trim(),
        email: String(u.email ?? ""),
        gender: String(u.gender ?? ""),
        country: u.country ? String(u.country) : "-",
        status: u.accountStatus?.state === "blocked" ? "blocked" : "active",
      }));

      setUsers(mappedUsers);
      setCurrentPage(1);
    } catch {
      setError("Failed to fetch users");
      showToast("Failed to fetch users", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  /* ============== PAGINATION ============== */

  // const totalPages = Math.ceil(users.length / ROWS_PER_PAGE);
  const startIndex = (currentPage - 1) * ROWS_PER_PAGE;
  const paginatedUsers = users.slice(startIndex, startIndex + ROWS_PER_PAGE);

  /* ============== ACTIONS ============== */

  const openBlockModal = (userId: string, action: "block" | "unblock") => {
    setBlockUserId(userId);
    setBlockAction(action);
  };

  const confirmBlockAction = async () => {
    if (!blockUserId) return;

    try {
      if (blockAction === "block") {
        await blockUserByAdmin(blockUserId, "Blocked by admin");
      } else {
        await unblockUserByAdmin(blockUserId);
      }

      const newStatus = blockAction === "block" ? "blocked" : "active";

      setUsers((prev) =>
        prev.map((u) =>
          u.id === blockUserId ? { ...u, status: newStatus } : u
        )
      );

      showToast(
        `User ${
          blockAction === "block" ? "blocked" : "unblocked"
        } successfully`,
        "success"
      );
    } catch {
      showToast("Failed to update user status", "error");
    } finally {
      setBlockUserId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteUserId) return;

    try {
      await deleteUserbyAdmin(deleteUserId);
      setUsers((prev) => prev.filter((u) => u.id !== deleteUserId));
      showToast("User deleted successfully", "success");
    } catch {
      showToast("Failed to delete user", "error");
    } finally {
      setDeleteUserId(null);
    }
  };

  /* ============== TOOLTIP ============== */

  const Tooltip = ({
    text,
    children,
    id,
  }: {
    text: string;
    children: React.ReactNode;
    id: string;
  }) => (
    <div
      className="relative inline-block"
      onMouseEnter={() => setHoveredButton(id)}
      onMouseLeave={() => setHoveredButton(null)}
    >
      {children}
      {hoveredButton === id && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50">
          <div className="bg-gray-900 text-white text-xs rounded-lg py-1.5 px-3 whitespace-nowrap shadow-lg">
            {text}
          </div>
        </div>
      )}
    </div>
  );

  /* ============== RENDER ============== */

  return (
    <div className="p-6 bg-gray-50 dark:bg-gray-900 min-h-screen">
      <div className="overflow-hidden rounded-xl border bg-white dark:bg-white/[0.03]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableCell>Username</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Gender</TableCell>
              <TableCell>Country</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>ID</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHeader>

          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7}>Loading users...</TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={7} className="text-red-500">
                  {error}
                </TableCell>
              </TableRow>
            ) : paginatedUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>No users found</TableCell>
              </TableRow>
            ) : (
              paginatedUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.gender}</TableCell>
                  <TableCell>{user.country}</TableCell>
                  <TableCell>{user.status}</TableCell>
                  <TableCell>{user.id}</TableCell>
                  <TableCell>
                    <Tooltip
                      text={
                        user.status === "active" ? "Block User" : "Unblock User"
                      }
                      id={`block-${user.id}`}
                    >
                      <button
                        onClick={() =>
                          openBlockModal(
                            user.id,
                            user.status === "active" ? "block" : "unblock"
                          )
                        }
                      >
                        {user.status === "active" ? "🔓" : "🔒"}
                      </button>
                    </Tooltip>

                    <Tooltip text="Delete User" id={`delete-${user.id}`}>
                      <button onClick={() => setDeleteUserId(user.id)}>
                        🗑
                      </button>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <ConfirmDelete
          open={deleteUserId !== null}
          onCancel={() => setDeleteUserId(null)}
          onConfirm={confirmDelete}
          message="Are you sure you want to delete this user?"
        />

        <ConfirmBlock
          open={blockUserId !== null}
          onCancel={() => setBlockUserId(null)}
          onConfirm={confirmBlockAction}
          action={blockAction}
        />
      </div>
    </div>
  );
}
