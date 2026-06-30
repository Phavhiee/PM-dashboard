// src/components/products/product-form-dialog.tsx
// Create or edit a product. Validates with Zod then calls Supabase client-side.
// RLS ensures only product_manager / super_admin can actually write.
'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Plus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'

// ─── Schema ───────────────────────────────────────────────────────────────────

const productSchema = z.object({
  name:           z.string().min(1, 'Name is required').max(100),
  description:    z.string().max(1000).optional().or(z.literal('')),
  category_id:    z.string().optional().or(z.literal('')),
  status:         z.enum(['planning', 'active', 'archived', 'sunset']),
  health_status:  z.enum(['healthy', 'at_risk', 'critical', 'unknown']),
  tech_stack:     z.string().max(500).optional().or(z.literal('')),
  vision:         z.string().max(3000).optional().or(z.literal('')),
  start_date:     z.string().optional().or(z.literal('')),
  target_date:    z.string().optional().or(z.literal('')),
  website_url:    z.string().url('Must be a valid URL').optional().or(z.literal('')),
  repository_url: z.string().url('Must be a valid URL').optional().or(z.literal('')),
})

type ProductFormValues = z.infer<typeof productSchema>

// ─── Props ────────────────────────────────────────────────────────────────────

interface Category { id: string; name: string }

interface ProductFormDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  categories: Category[]
  // When editing, pass the existing product data
  product?: {
    id: string
    name: string
    description: string | null
    category_id: string | null
    status: string
    health_status: string
    tech_stack: string[]
    vision: string | null
    start_date: string | null
    target_date: string | null
    website_url: string | null
    repository_url: string | null
  }
}

export function ProductFormDialog({
  open,
  onOpenChange,
  categories,
  product,
}: ProductFormDialogProps) {
  const router = useRouter()
  const supabase = createClient()
  const isEdit = !!product

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name:           product?.name ?? '',
      description:    product?.description ?? '',
      category_id:    product?.category_id ?? '',
      status:         (product?.status as ProductFormValues['status']) ?? 'planning',
      health_status:  (product?.health_status as ProductFormValues['health_status']) ?? 'unknown',
      tech_stack:     product?.tech_stack?.join(', ') ?? '',
      vision:         product?.vision ?? '',
      start_date:     product?.start_date ?? '',
      target_date:    product?.target_date ?? '',
      website_url:    product?.website_url ?? '',
      repository_url: product?.repository_url ?? '',
    },
  })

  // Reset form when product changes (e.g., switching between edit targets)
  useEffect(() => {
    if (open) {
      reset({
        name:           product?.name ?? '',
        description:    product?.description ?? '',
        category_id:    product?.category_id ?? '',
        status:         (product?.status as ProductFormValues['status']) ?? 'planning',
        health_status:  (product?.health_status as ProductFormValues['health_status']) ?? 'unknown',
        tech_stack:     product?.tech_stack?.join(', ') ?? '',
        vision:         product?.vision ?? '',
        start_date:     product?.start_date ?? '',
        target_date:    product?.target_date ?? '',
        website_url:    product?.website_url ?? '',
        repository_url: product?.repository_url ?? '',
      })
    }
  }, [open, product, reset])

  const onSubmit = async (values: ProductFormValues) => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { toast.error('Not authenticated'); return }

    const payload = {
      name:           values.name,
      description:    values.description || null,
      category_id:    values.category_id || null,
      status:         values.status,
      health_status:  values.health_status,
      tech_stack:     values.tech_stack
        ? values.tech_stack.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
      vision:         values.vision || null,
      start_date:     values.start_date || null,
      target_date:    values.target_date || null,
      website_url:    values.website_url || null,
      repository_url: values.repository_url || null,
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const table = (supabase.from as any)('products')
    if (isEdit && product) {
      const { error } = await table.update(payload).eq('id', product.id)
      if (error) { toast.error(error.message); return }
      toast.success('Product updated')
    } else {
      const { data, error } = await table
        .insert({ ...payload, owner_id: user.id })
        .select('id')
        .single()
      if (error) { toast.error(error.message); return }
      toast.success('Product created')
      if (data?.id) router.push(`/products/${data.id}`)
    }

    onOpenChange(false)
    router.refresh()
  }

  const status = watch('status')
  const health = watch('health_status')
  const category = watch('category_id')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit Product' : 'New Product'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">

          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name">Product name <span className="text-red-500">*</span></Label>
            <Input id="name" placeholder="e.g. Customer Portal" {...register('name')} />
            {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" rows={3} placeholder="What does this product do?" {...register('description')} />
          </div>

          {/* Category + Status + Health — 3 cols */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setValue('category_id', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">— None —</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Status <span className="text-red-500">*</span></Label>
              <Select value={status} onValueChange={(v) => setValue('status', v as ProductFormValues['status'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                  <SelectItem value="sunset">Sunset</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Health Status <span className="text-red-500">*</span></Label>
              <Select value={health} onValueChange={(v) => setValue('health_status', v as ProductFormValues['health_status'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="healthy">🟢 Healthy</SelectItem>
                  <SelectItem value="at_risk">🟡 At Risk</SelectItem>
                  <SelectItem value="critical">🔴 Critical</SelectItem>
                  <SelectItem value="unknown">⚪ Unknown</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Dates */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="start_date">Start Date</Label>
              <Input id="start_date" type="date" {...register('start_date')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="target_date">Target Date</Label>
              <Input id="target_date" type="date" {...register('target_date')} />
            </div>
          </div>

          {/* Tech Stack */}
          <div className="space-y-1.5">
            <Label htmlFor="tech_stack">Tech Stack</Label>
            <Input
              id="tech_stack"
              placeholder="Next.js, TypeScript, Supabase (comma-separated)"
              {...register('tech_stack')}
            />
            <p className="text-xs text-muted-foreground">Separate technologies with commas</p>
          </div>

          {/* Vision */}
          <div className="space-y-1.5">
            <Label htmlFor="vision">Vision / Mission</Label>
            <Textarea id="vision" rows={3} placeholder="What is the long-term vision for this product?" {...register('vision')} />
          </div>

          {/* URLs */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="website_url">Website URL</Label>
              <Input id="website_url" type="url" placeholder="https://..." {...register('website_url')} />
              {errors.website_url && <p className="text-xs text-red-500">{errors.website_url.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="repository_url">Repository URL</Label>
              <Input id="repository_url" type="url" placeholder="https://github.com/..." {...register('repository_url')} />
              {errors.repository_url && <p className="text-xs text-red-500">{errors.repository_url.message}</p>}
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Create Product'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
