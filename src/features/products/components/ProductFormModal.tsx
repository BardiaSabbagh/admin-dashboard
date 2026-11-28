import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ImagePlus, X } from 'lucide-react';
import type { Product } from '@/types';
import { PRODUCT_STATUSES } from '@/types';
import { Modal } from '@/components/modals/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { FormField } from '@/components/forms/FormField';
import { ProductImage } from '@/components/ui/ProductImage';
import { ApiError, getErrorMessage } from '@/services/api/errors';
import { toast } from '@/stores/toastStore';
import { productFormSchema, type ProductFormInput, type ProductFormValues } from '../schemas';
import { useBrands, useCategories, useCreateProduct, useUpdateProduct } from '../hooks/useProducts';

const MAX_UPLOAD_BYTES = 400 * 1024;

const EMPTY: ProductFormInput = {
  name: '',
  description: '',
  sku: '',
  categoryId: '',
  brand: '',
  price: 0,
  originalPrice: 0,
  stock: 0,
  lowStockThreshold: 10,
  image: '',
  status: 'Active',
};

function toValues(p: Product): ProductFormInput {
  const { name, description, sku, categoryId, brand, price, originalPrice, stock, lowStockThreshold, image, status } = p;
  return { name, description, sku, categoryId, brand, price, originalPrice, stock, lowStockThreshold, image, status };
}

export interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
}

export function ProductFormModal({ open, onClose, product }: ProductFormModalProps) {
  const isEdit = Boolean(product);
  const { data: categories } = useCategories();
  const { data: brands } = useBrands();
  const create = useCreateProduct();
  const update = useUpdateProduct();
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProductFormInput, unknown, ProductFormValues>({ resolver: zodResolver(productFormSchema), defaultValues: EMPTY });

  useEffect(() => {
    if (open) reset(product ? toValues(product) : EMPTY);
  }, [open, product, reset]);

  const image = watch('image');
  const categoryId = watch('categoryId');
  const fallbackImage = categories?.find((c) => c.id === categoryId)?.slug;

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('image', { message: 'Choose an image file (PNG, JPG, WebP, SVG).' });
    if (file.size > MAX_UPLOAD_BYTES) return setError('image', { message: 'Image must be 400 KB or smaller (stored in the browser).' });
    const reader = new FileReader();
    reader.onload = () => setValue('image', String(reader.result), { shouldDirty: true, shouldValidate: true });
    reader.onerror = () => setError('image', { message: 'Could not read the file.' });
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: ProductFormValues) => {
    const category = categories?.find((c) => c.id === values.categoryId);
    // Fall back to the category's local placeholder image.
    const input = { ...values, image: values.image || (category ? `/products/${category.slug}.svg` : '') };
    try {
      if (isEdit && product) {
        await update.mutateAsync({ id: product.id, input });
        toast.success('Product updated', input.name);
      } else {
        await create.mutateAsync(input);
      }
      onClose();
    } catch (error) {
      if (error instanceof ApiError && (error.field === 'sku' || error.field === 'categoryId')) setError(error.field, { message: error.message });
      else toast.error('Could not save product', getErrorMessage(error));
    }
  };

  const num = { valueAsNumber: true } as const;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!isSubmitting}
      title={isEdit ? 'Edit product' : 'Create product'}
      description={isEdit ? product?.name : 'Add a new product to the catalog.'}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={isSubmitting} disabled={isEdit && !isDirty}>
            {isEdit ? 'Save changes' : 'Create product'}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Product name" error={errors.name?.message} required className="sm:col-span-2">
            <Input data-autofocus {...register('name')} />
          </FormField>
          <FormField label="Description" error={errors.description?.message} required className="sm:col-span-2">
            <Textarea rows={3} {...register('description')} />
          </FormField>
          <FormField label="SKU" error={errors.sku?.message} required hint="Letters, numbers and dashes">
            <Input className="font-mono uppercase" {...register('sku')} />
          </FormField>
          <FormField label="Brand" error={errors.brand?.message} required>
            <Input list="brand-options" {...register('brand')} />
          </FormField>
          <datalist id="brand-options">
            {brands?.map((b) => <option key={b} value={b} />)}
          </datalist>
          <FormField label="Category" error={errors.categoryId?.message} required>
            <Select placeholder="Select a category" options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))} {...register('categoryId')} />
          </FormField>
          <FormField label="Status" error={errors.status?.message} required>
            <Select options={PRODUCT_STATUSES} {...register('status')} />
          </FormField>
          <FormField label="Price" error={errors.price?.message} required>
            <Input type="number" step="0.01" min="0" inputMode="decimal" {...register('price', num)} />
          </FormField>
          <FormField label="Original price" error={errors.originalPrice?.message} required hint="Shown as a strikethrough when higher than price">
            <Input type="number" step="0.01" min="0" inputMode="decimal" {...register('originalPrice', num)} />
          </FormField>
          <FormField label="Stock quantity" error={errors.stock?.message} required>
            <Input type="number" step="1" min="0" inputMode="numeric" {...register('stock', num)} />
          </FormField>
          <FormField label="Low stock threshold" error={errors.lowStockThreshold?.message} required>
            <Input type="number" step="1" min="0" inputMode="numeric" {...register('lowStockThreshold', num)} />
          </FormField>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-fg">Product image</legend>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <ProductImage src={image || (fallbackImage ? `/products/${fallbackImage}.svg` : undefined)} alt="Product preview" className="h-24 w-24" />
            <div className="flex-1 space-y-2">
              <Input
                aria-label="Image URL"
                placeholder="https://… or leave empty for the category placeholder"
                invalid={!!errors.image}
                value={image.startsWith('data:') ? 'Uploaded image' : image}
                readOnly={image.startsWith('data:')}
                onChange={(e) => setValue('image', e.target.value, { shouldDirty: true, shouldValidate: true })}
              />
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" leftIcon={<ImagePlus className="h-3.5 w-3.5" />} onClick={() => fileRef.current?.click()}>
                  Upload image
                </Button>
                {image && (
                  <Button size="sm" variant="ghost" leftIcon={<X className="h-3.5 w-3.5" />} onClick={() => setValue('image', '', { shouldDirty: true })}>
                    Remove
                  </Button>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
              </div>
              {errors.image ? (
                <p className="text-xs text-danger" role="alert">
                  {errors.image.message}
                </p>
              ) : (
                <p className="text-xs text-fg-muted">Max 400 KB. Uploaded images are stored in this browser only.</p>
              )}
            </div>
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}
