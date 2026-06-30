// src/components/products/product-detail-actions.tsx
// Client component: Edit and Delete buttons on the product detail page.
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import { ProductFormDialog } from './product-form-dialog'

interface Props {
  productId: string
  product: {
    id: string; name: string; description: string | null; category_id: string | null
    status: string; health_status: string; tech_stack: string[]
    vision: string | null; start_date: string | null; target_date: string | null
    website_url: string | null; repository_url: string | null
  }
  canEdit: boolean
}

export function ProductDetailActions({ productId, product, canEdit }: Props) {
  const router = useRouter()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    const supabase = createClient()
    const { error } = await supabase.from('products').delete().eq('id', productId)
    if (error) {
      toast.error(error.message)
      setDeleting(false)
      return
    }
    toast.success('Product deleted')
    router.push('/products')
    router.refresh()
  }

  if (!canEdit) return null

  return (
    <>
      <div className="flex items-center gap-2 shrink-0">
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-3.5 w-3.5 mr-1.5" /> Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950/40"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
        </Button>
      </div>

      {/* Edit dialog — no categories prop needed here; they're fetched inside */}
      <ProductFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        categories={[]}  // ProductDetailActions is mounted after categories are fetched on the list page
        product={product}
      />

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete product?</DialogTitle>
            <DialogDescription>
              This will permanently delete <strong>{product.name}</strong> and cannot be undone.
              Associated projects, tasks, and tickets will not be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
