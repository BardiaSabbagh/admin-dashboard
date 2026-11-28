import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { invalidateDomain, queryKeys } from '@/services/api/queryKeys';
import { getErrorMessage } from '@/services/api/errors';
import { toast } from '@/stores/toastStore';
import { productsService } from '../services/productsService';
import type { ProductInput, ProductListParams, StockAdjustment } from '../types';

export function useProducts(params: ProductListParams) {
  return useQuery({
    queryKey: queryKeys.products.list(params),
    queryFn: () => productsService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.products.detail(id ?? ''),
    queryFn: () => productsService.get(id as string),
    enabled: Boolean(id),
  });
}

export function useBrands() {
  return useQuery({ queryKey: queryKeys.products.brands, queryFn: () => productsService.brands() });
}

export function useCategories() {
  return useQuery({ queryKey: queryKeys.products.categories, queryFn: () => productsService.categories() });
}

export function useCreateProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: ProductInput) => productsService.create(input),
    onSuccess: (p) => {
      toast.success('Product created', p.name);
      return invalidateDomain(client, 'products');
    },
  });
}

export function useUpdateProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ProductInput> }) => productsService.update(id, input),
    onSuccess: () => invalidateDomain(client, 'products'),
  });
}

export function useDeleteProduct() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productsService.remove(id),
    onSuccess: () => {
      toast.success('Product deleted');
      return invalidateDomain(client, 'products');
    },
    onError: (error) => toast.error('Could not delete product', getErrorMessage(error)),
  });
}

export function useAdjustStock() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, adjustment }: { id: string; adjustment: StockAdjustment }) => productsService.adjustStock(id, adjustment),
    onSuccess: (p) => {
      toast.success('Stock updated', `${p.name}: ${p.stock} units in stock.`);
      return invalidateDomain(client, 'products');
    },
    onError: (error) => toast.error('Could not update stock', getErrorMessage(error)),
  });
}

export function useCategoryMutations() {
  const client = useQueryClient();
  const onSuccess = () => invalidateDomain(client, 'products');
  return {
    create: useMutation({ mutationFn: (name: string) => productsService.createCategory(name), onSuccess }),
    rename: useMutation({ mutationFn: ({ id, name }: { id: string; name: string }) => productsService.renameCategory(id, name), onSuccess }),
    remove: useMutation({
      mutationFn: (id: string) => productsService.deleteCategory(id),
      onSuccess,
      onError: (error) => toast.error('Could not delete category', getErrorMessage(error)),
    }),
  };
}
