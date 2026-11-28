import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidateDomain, queryKeys } from '@/services/api/queryKeys';
import { getErrorMessage } from '@/services/api/errors';
import { toast } from '@/stores/toastStore';
import { usersService } from '../services/usersService';
import type { UserInput, UserListParams } from '../types';

export function useUsers(params: UserListParams) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => usersService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useUser(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.users.detail(id ?? ''),
    queryFn: () => usersService.get(id as string),
    enabled: Boolean(id),
  });
}

export function useCreateUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: UserInput) => usersService.create(input),
    onSuccess: (user) => {
      toast.success('User created', `${user.firstName} ${user.lastName} was added.`);
      return invalidateDomain(client, 'users');
    },
  });
}

export function useUpdateUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<UserInput> }) => usersService.update(id, input),
    onSuccess: () => invalidateDomain(client, 'users'),
  });
}

export function useDeleteUser() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usersService.remove(id),
    onSuccess: () => {
      toast.success('User deleted');
      return invalidateDomain(client, 'users');
    },
    onError: (error) => toast.error('Could not delete user', getErrorMessage(error)),
  });
}
