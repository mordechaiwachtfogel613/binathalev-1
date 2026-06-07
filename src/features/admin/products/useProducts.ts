import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductStats,
  createProductPrice,
  updateProductPrice,
  createAnalysisConfig,
  updateAnalysisConfig,
  getPromptChains,
  getPromptChain,
  createPromptChain,
  createPromptStep,
  updatePromptStep,
  updateAllPromptSteps,
  deletePromptStep,
  publishPromptChain,
  deletePromptChain,
  ProductFilterParams,
} from '@/api/admin/products'
import { useState } from 'react'

export function useProducts(params: ProductFilterParams = {}) {
  return useQuery({
    queryKey: ['admin-products', params],
    queryFn: () => getProducts(params),
  })
}

export function useProduct(productId: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['admin-product', productId],
    queryFn: () => getProduct(productId),
    enabled: options?.enabled !== undefined ? options.enabled : !!productId,
  })
}

export function useCreateProduct() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    },
  })
}

export function useUpdateProduct() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, data }: { productId: string; data: any }) =>
      updateProduct(productId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
      queryClient.invalidateQueries({ queryKey: ['admin-product'] })
    },
  })
}

export function useDeleteProduct() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (productId: string) => deleteProduct(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    },
  })
}

export function useProductStats() {
  return useQuery({
    queryKey: ['admin-product-stats'],
    queryFn: getProductStats,
  })
}

export function useCreatePrice() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, data }: { productId: string; data: any }) =>
      createProductPrice(productId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-product'] })
    },
  })
}

export function useUpdatePrice() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, priceId, data }: { productId: string; priceId: string; data: any }) =>
      updateProductPrice(productId, priceId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-product'] })
    },
  })
}

export function useCreateConfig() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, data }: { productId: string; data: any }) =>
      createAnalysisConfig(productId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-product'] })
    },
  })
}

export function useUpdateConfig() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, configId, data }: { productId: string; configId: string; data: any }) =>
      updateAnalysisConfig(productId, configId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-product'] })
    },
  })
}

export function useProductFilters() {
  const [filters, setFilters] = useState<ProductFilterParams>({
    page: 1,
    page_size: 25,
  })

  // TODO: type this
  const updateFilter = (key: keyof ProductFilterParams, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 1,
    }))
  }

  const resetFilters = () => {
    setFilters({
      page: 1,
      page_size: 25,
    })
  }

  return {
    filters,
    setFilters,
    updateFilter,
    resetFilters,
  }
}

// Prompt Chains Hooks

export function usePromptChains(productId: string, purpose?: 'generation' | 'validation') {
  return useQuery({
    queryKey: ['admin-prompt-chains', productId, purpose],
    queryFn: () => getPromptChains(productId, purpose),
    enabled: !!productId,
  })
}

export function usePromptChain(productId: string, chainId: string) {
  return useQuery({
    queryKey: ['admin-prompt-chain', productId, chainId],
    queryFn: () => getPromptChain(productId, chainId),
    enabled: !!productId && !!chainId,
  })
}

export function useCreatePromptChain() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, data }: { productId: string; data: any }) =>
      createPromptChain(productId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chains', variables.productId] })
      queryClient.invalidateQueries({ queryKey: ['admin-product', variables.productId] })
    },
  })
}

export function useCreatePromptStep() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, chainId, data }: { productId: string; chainId: string; data: any }) =>
      createPromptStep(productId, chainId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chain', variables.productId, variables.chainId] })
    },
  })
}

export function useUpdatePromptStep() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, chainId, stepId, data }: { 
      productId: string
      chainId: string
      stepId: string
      data: any 
    }) => updatePromptStep(productId, chainId, stepId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chain', variables.productId, variables.chainId] })
    },
  })
}

export function useUpdateAllPromptSteps() {
  const queryClient = useQueryClient()
  
  return useMutation({
    // TODO: type this
    mutationFn: ({ productId, chainId, data }: { productId: string; chainId: string; data: any }) =>
      updateAllPromptSteps(productId, chainId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chain', variables.productId, variables.chainId] })
    },
  })
}

export function useDeletePromptStep() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ productId, chainId, stepId }: { productId: string; chainId: string; stepId: string }) =>
      deletePromptStep(productId, chainId, stepId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chain', variables.productId, variables.chainId] })
    },
  })
}

export function usePublishPromptChain() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ productId, chainId }: { productId: string; chainId: string }) =>
      publishPromptChain(productId, chainId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chains', variables.productId] })
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chain', variables.productId, variables.chainId] })
    },
  })
}

export function useDeletePromptChain() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ productId, chainId }: { productId: string; chainId: string }) =>
      deletePromptChain(productId, chainId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-prompt-chains', variables.productId] })
      queryClient.invalidateQueries({ queryKey: ['admin-product', variables.productId] })
    },
  })
}
