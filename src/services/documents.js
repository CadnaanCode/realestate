import { supabase } from './supabase'

export const uploadDocument = async (file, rentId, fileType) => {
  try {
    // Validate file type
    const allowedTypes = ['pdf', 'image', 'doc']
    if (!allowedTypes.includes(fileType)) {
      throw new Error('Invalid file type. Allowed types: PDF, Image, DOC/DOCX')
    }

    // Validate file extension
    const fileExt = file.name.split('.').pop().toLowerCase()
    const allowedExtensions = {
      pdf: ['pdf'],
      image: ['jpg', 'jpeg', 'png'],
      doc: ['doc', 'docx'],
    }

    if (!allowedExtensions[fileType].includes(fileExt)) {
      throw new Error(`File extension .${fileExt} does not match selected type ${fileType}`)
    }

    // Generate unique file name
    const timestamp = Date.now()
    const fileName = `${rentId}_${timestamp}.${fileExt}`
    const filePath = `rents/${rentId}/${fileName}`

    // Upload file to Supabase Storage (bucket: documents)
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('documents')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      throw new Error('Failed to upload document: ' + uploadError.message)
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('documents')
      .getPublicUrl(filePath)

    // Save document record in database
    const { data, error } = await supabase
      .from('documents')
      .insert([
        {
          rent_id: rentId,
          file_url: publicUrl,
          file_name: file.name, // Store original file name
          file_type: fileType,
        },
      ])
      .select()
      .single()

    if (error) {
      // If database insert fails, try to delete the uploaded file
      await supabase.storage.from('documents').remove([filePath])
      throw new Error('Failed to save document record: ' + error.message)
    }

    return data
  } catch (error) {
    console.error('Document upload error:', error)
    throw error
  }
}

export const getDocumentsByRent = async (rentId) => {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('rent_id', rentId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data
}

export const deleteDocument = async (id, fileUrl) => {
  try {
    // Extract file path from URL
    // URL format: https://[project].supabase.co/storage/v1/object/public/documents/rents/[rent_id]/[filename]
    const urlParts = fileUrl.split('/')
    const filePathIndex = urlParts.findIndex((part) => part === 'documents') + 1
    const filePath = urlParts.slice(filePathIndex).join('/')

    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from('documents')
      .remove([filePath])

    if (storageError) {
      console.error('Storage delete error:', storageError)
      // Continue to delete from database even if storage delete fails
    }

    // Delete from database
    const { error } = await supabase.from('documents').delete().eq('id', id)

    if (error) throw error
  } catch (error) {
    console.error('Delete document error:', error)
    throw new Error('Failed to delete document: ' + error.message)
  }
}

