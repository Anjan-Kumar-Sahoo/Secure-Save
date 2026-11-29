import { Response } from 'express';
import { Collection, CollectionItem } from '../models/collection-model';
import { asyncHandler, createError } from '../../../utils/error-handler';

const getCollectionItems = asyncHandler(async (req: any, res: Response) => {
  const userId = req.userId;
  const { collectionId } = req.params;

  // Verify parent collection exists and belongs to authenticated user
  const parentCollection = await Collection.findOne({ _id: collectionId, userId });
  if (!parentCollection) {
    throw createError(new Error('Collection not found'), 'GetCollectionItems', 404);
  }

  const items = await CollectionItem.find({ collectionId, userId }).sort({ createdAt: -1 });

  res.json({
    success: true,
    message: 'Items retrieved successfully',
    data: { items }
  });
});

const createCollectionItem = asyncHandler(async (req: any, res: Response) => {
  const userId = req.userId;
  const { collectionId } = req.params;
  const { itemType, title, encryptedPayload, encryptionVersion, fileReferences } = req.body;

  // Verify parent collection exists and belongs to authenticated user before creating item
  const parentCollection = await Collection.findOne({ _id: collectionId, userId });
  if (!parentCollection) {
    throw createError(new Error('Collection not found'), 'CreateCollectionItem', 404);
  }

  // Verify encryptedPayload does not exceed MongoDB 16MB BSON document safety threshold (15MB limit)
  if (encryptedPayload && encryptedPayload.length > 15 * 1024 * 1024) {
    throw createError(new Error('Encrypted file payload exceeds the maximum document storage limit.'), 'CreateCollectionItem', 413);
  }

  const item = await CollectionItem.create({
    userId,
    collectionId,
    itemType,
    title,
    encryptedPayload,
    encryptionVersion,
    fileReferences
  });

  res.json({
    success: true,
    message: 'Item created successfully',
    data: { item }
  });
});

const getCollectionItem = asyncHandler(async (req: any, res: Response) => {
  const userId = req.userId;
  const { id } = req.params;

  const item = await CollectionItem.findOne({ _id: id, userId });
  if (!item) {
    throw createError(new Error('Item not found'), 'GetItem', 404);
  }

  res.json({
    success: true,
    message: 'Item retrieved successfully',
    data: { item }
  });
});

const updateCollectionItem = asyncHandler(async (req: any, res: Response) => {
  const userId = req.userId;
  const { id } = req.params;
  const { title, encryptedPayload, encryptionVersion, fileReferences } = req.body;

  const item = await CollectionItem.findOneAndUpdate(
    { _id: id, userId },
    { title, encryptedPayload, encryptionVersion, fileReferences, updatedAt: new Date() },
    { new: true }
  );

  if (!item) {
    throw createError(new Error('Item not found'), 'UpdateItem', 404);
  }

  res.json({
    success: true,
    message: 'Item updated successfully',
    data: { item }
  });
});

const deleteCollectionItem = asyncHandler(async (req: any, res: Response) => {
  const userId = req.userId;
  const { id } = req.params;

  const item = await CollectionItem.findOneAndDelete({ _id: id, userId });
  if (!item) {
    throw createError(new Error('Item not found'), 'DeleteItem', 404);
  }

  res.json({
    success: true,
    message: 'Item deleted successfully'
  });
});

export { getCollectionItems, createCollectionItem, getCollectionItem, updateCollectionItem, deleteCollectionItem };