import { useEffect, useMemo, useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { PageHero, heroPrimaryAction, pageSurfaceClass } from '../components/layout/PageHero';
import { AppIcon } from '../components/icons/AppIcon';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { LoadingOverlay } from '../components/common/LoadingOverlay';
import { useAppSelector } from '../store/hooks';
import { UserRole } from '../types/auth.types';
import { dealerService, type Dealer } from '../services/dealer.service';
import { mediaService } from '../services/media.service';
import { ProductMediaPanel } from '../components/work/ProductMediaPanel';
import {
  shipmentService,
  type DealerBalance,
  type DealerReceipt,
  type DestinationType,
  type Shipment,
  type ShipmentLine,
  type ShipmentStockItem,
} from '../services/shipment.service';
import { MagnifyingGlassIcon, PhotoIcon, XMarkIcon } from '@heroicons/react/24/outline';

type TabId = 'stock' | 'shipments' | 'receive' | 'balances';

const today = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

const formatDate = (value: string) => {
  const [year, month, day] = value.split('-');
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
};

const formatQty = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

const formatDateTime = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const fieldClass =
  'mt-1.5 min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-900/40 sm:text-sm';

const searchClass =
  'min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-base outline-none focus:border-blue-400 focus:bg-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm';

const codeTitle = (name: string, productCode?: string) => productCode || name;

const codeSubtitle = (name: string, productCode?: string, size?: string) =>
  [productCode ? name : '', size ? `Cỡ ${size}` : ''].filter(Boolean).join(' · ') || 'Chưa có mã';

const productFamily = (productCode?: string, size?: string) => {
  if (!productCode) return '';
  const code = productCode.trim();
  if (code.length < 2) return '';
  const last = code.slice(-1).toUpperCase();
  if (!/^[A-F]$/.test(last)) return '';
  if (size && size.trim() && last !== size.trim().toUpperCase()) return '';
  return code.slice(0, -1);
};

const familySizes = (items: Array<{ size?: string; productCode?: string }>) =>
  items.map((item) => item.size || item.productCode?.slice(-1) || '').filter(Boolean).join(', ');

const setsFrom = <T,>(items: T[], familyOf: (item: T) => string) => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const family = familyOf(item);
    if (!family) continue;
    const rows = groups.get(family) || [];
    rows.push(item);
    groups.set(family, rows);
  }
  return Array.from(groups.entries())
    .filter(([, rows]) => rows.length > 1)
    .map(([family, rows]) => ({ family, rows }));
};

const matchesProduct = (keyword: string, name: string, productCode?: string, size?: string) => {
  if (!keyword) return true;
  const family = productFamily(productCode, size);
  return `${name} ${productCode || ''} ${size || ''} ${family}`.toLowerCase().includes(keyword);
};

const lineTotal = (items: Array<{ quantity: number }>) => items.reduce((sum, item) => sum + item.quantity, 0);

const channelLabel = (type?: ShipmentStockItem['fulfillmentType']) =>
  type === 'internal' ? 'Nội bộ' : type === 'customer' ? 'Khách ngoài' : 'Chưa phân loại';

const stockChannelText = (item: ShipmentStockItem) =>
  [channelLabel(item.fulfillmentType), item.fulfillmentType === 'customer' ? item.customerName || 'Chưa chọn khách' : '']
    .filter(Boolean)
    .join(' · ');

const shipmentSelectionIssue = (items: ShipmentStockItem[]) => {
  const types = new Set(items.map((item) => item.fulfillmentType).filter(Boolean));
  if (types.size > 1) return 'Một phiếu chỉ xuất cùng loại: nội bộ hoặc khách ngoài';
  const customerIds = new Set(items.map((item) => item.customerId).filter(Boolean));
  if (customerIds.size > 1) return 'Các mã trong phiếu phải cùng một khách';
  return null;
};

const setChannelLabel = (rows: ShipmentStockItem[]) => {
  const labels = new Set(rows.map((row) => channelLabel(row.fulfillmentType)));
  return labels.size === 1 ? Array.from(labels)[0] : 'Nhiều loại';
};

const groupByDate = <T,>(rows: T[], dateOf: (row: T) => string) => {
  const groups: Array<{ date: string; rows: T[] }> = [];
  for (const row of rows) {
    const date = dateOf(row);
    const last = groups[groups.length - 1];
    if (!last || last.date !== date) groups.push({ date, rows: [row] });
    else last.rows.push(row);
  }
  return groups;
};

const statusFilters = [
  { id: 'active', label: 'Đang hiệu lực' },
  { id: 'cancelled', label: 'Đã hủy' },
  { id: 'all', label: 'Tất cả' },
] as const;

export const ShipmentPage = () => {
  const { user } = useAppSelector((state) => state.auth);
  const isAdmin = user?.role === UserRole.ADMIN;

  const [tab, setTab] = useState<TabId>('stock');
  const [stock, setStock] = useState<ShipmentStockItem[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [receipts, setReceipts] = useState<DealerReceipt[]>([]);
  const [balances, setBalances] = useState<DealerBalance[]>([]);
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [covers, setCovers] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<{ id: string; name: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'remaining' | 'done' | 'all'>('remaining');
  const [channelFilter, setChannelFilter] = useState<'all' | 'customer' | 'internal'>('all');
  const [expandedStockId, setExpandedStockId] = useState<string | null>(null);
  const [expandedStockSet, setExpandedStockSet] = useState<string | null>(null);
  const [slipSearch, setSlipSearch] = useState('');
  const [receiptSearch, setReceiptSearch] = useState('');
  const [balanceSearch, setBalanceSearch] = useState('');
  const [slipStatus, setSlipStatus] = useState<'active' | 'cancelled' | 'all'>('active');
  const [receiptStatus, setReceiptStatus] = useState<'active' | 'cancelled' | 'all'>('active');

  const [shipOpen, setShipOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [editingShipmentId, setEditingShipmentId] = useState<string | null>(null);
  const [editingReceiptId, setEditingReceiptId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [shippedAt, setShippedAt] = useState(today());
  const [destinationType, setDestinationType] = useState<DestinationType>('customer');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [selectedDealerId, setSelectedDealerId] = useState('');
  const [dealerQuery, setDealerQuery] = useState('');
  const [shipNote, setShipNote] = useState('');
  const [shipQuery, setShipQuery] = useState('');
  const [selectedShipIds, setSelectedShipIds] = useState<string[]>([]);
  const [shipQty, setShipQty] = useState<Record<string, string>>({});
  const [shipSetQty, setShipSetQty] = useState<Record<string, string>>({});

  const [receivedAt, setReceivedAt] = useState(today());
  const [dealerName, setDealerName] = useState('');
  const [receiveNote, setReceiveNote] = useState('');
  const [receiveQuery, setReceiveQuery] = useState('');
  const [selectedReceiveIds, setSelectedReceiveIds] = useState<string[]>([]);
  const [receiveQty, setReceiveQty] = useState<Record<string, string>>({});
  const [receiveSetQty, setReceiveSetQty] = useState<Record<string, string>>({});

  const loadAll = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [nextStock, nextShipments, nextReceipts, nextBalances, nextDealers, nextCovers] = await Promise.all([
        shipmentService.stock(),
        shipmentService.list(),
        shipmentService.receipts(),
        shipmentService.balances(),
        dealerService.list(true),
        mediaService.getCovers().catch(() => []),
      ]);
      setStock(nextStock);
      setShipments(nextShipments);
      setReceipts(nextReceipts);
      setBalances(nextBalances);
      setDealers(nextDealers);
      setCovers(Object.fromEntries(nextCovers.map((cover) => [cover.workItemId, cover.publicUrl])));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không tải được dữ liệu xuất hàng');
    } finally {
      setIsLoading(false);
    }
  };

  const refreshCovers = async () => {
    try {
      const nextCovers = await mediaService.getCovers();
      setCovers(Object.fromEntries(nextCovers.map((cover) => [cover.workItemId, cover.publicUrl])));
    } catch {
      // Ảnh mới vẫn xem được trong khung ảnh, danh sách sẽ lấy lại khi tải trang.
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const visibleStock = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return stock.filter((item) => {
      if (!item.fulfillmentType) return false;
      if (stockFilter === 'remaining' && item.quantityRemaining <= 0) return false;
      if (stockFilter === 'done' && item.quantityRemaining > 0) return false;
      if (channelFilter === 'customer' && item.fulfillmentType !== 'customer') return false;
      if (channelFilter === 'internal' && item.fulfillmentType !== 'internal') return false;
      return matchesProduct(keyword, item.name, item.productCode, item.size);
    });
  }, [stock, search, stockFilter, channelFilter]);

  const stockBlocks = useMemo(() => {
    const sets = setsFrom(visibleStock, (item) => productFamily(item.productCode, item.size));
    const seen = new Set<string>();
    const blocks: Array<
      | { kind: 'set'; family: string; rows: ShipmentStockItem[] }
      | { kind: 'item'; item: ShipmentStockItem }
    > = [];
    for (const item of visibleStock) {
      const family = productFamily(item.productCode, item.size);
      const set = sets.find((entry) => entry.family === family);
      if (set) {
        if (seen.has(family)) continue;
        seen.add(family);
        blocks.push({ kind: 'set', family, rows: set.rows });
      } else {
        blocks.push({ kind: 'item', item });
      }
    }
    return blocks;
  }, [visibleStock]);

  const editingShipment = shipments.find((shipment) => shipment.id === editingShipmentId) || null;
  const editingReceipt = receipts.find((receipt) => receipt.id === editingReceiptId) || null;
  const editingShipQty = new Map((editingShipment?.items || []).map((item) => [item.workItemId, item.quantity]));
  const editingReceiveQty = new Map((editingReceipt?.items || []).map((item) => [item.workItemId, item.quantity]));
  const shippable = stock.filter((item) => {
    const remaining = item.quantityRemaining + (editingShipQty.get(item.id) || 0);
    if (remaining <= 0 && !editingShipQty.has(item.id)) return false;
    if (!item.fulfillmentType) return false;
    if (!editingShipmentId) return true;
    return destinationType === 'dealer' ? item.fulfillmentType === 'internal' : item.fulfillmentType === 'customer';
  });
  const dealerOptions = Array.from(
    new Map(
      balances
        .filter((row) => row.quantityOutstanding > 0 || (editingReceipt && row.dealerName === editingReceipt.dealerName))
        .map((row) => [row.dealerKey, row.dealerName])
    ).entries()
  );
  const receiveRows = balances
    .filter((row) => row.dealerName === dealerName || row.dealerKey === dealerName)
    .map((row) => ({
      ...row,
      quantityOutstanding: row.quantityOutstanding + (editingReceiveQty.get(row.workItemId) || 0),
    }))
    .filter((row) => row.quantityOutstanding > 0);
  const filteredDealers = useMemo(() => {
    const keyword = dealerQuery.trim().toLowerCase();
    if (!keyword) return dealers;
    return dealers.filter((dealer) =>
      `${dealer.name} ${dealer.phone || ''} ${dealer.address || ''}`.toLowerCase().includes(keyword)
    );
  }, [dealers, dealerQuery]);

  const shipKeyword = shipQuery.trim().toLowerCase();
  const selectedShipLines = selectedShipIds
    .map((id) => shippable.find((item) => item.id === id))
    .filter((item): item is ShipmentStockItem => Boolean(item));
  const shipSearchResults = shippable.filter(
    (item) => !selectedShipIds.includes(item.id) && matchesProduct(shipKeyword, item.name, item.productCode, item.size)
  );
  const shipSearchSets = setsFrom(shipSearchResults, (item) => productFamily(item.productCode, item.size));
  const selectedShipSets = setsFrom(selectedShipLines, (item) => productFamily(item.productCode, item.size));
  const selectedShipSetIds = new Set(selectedShipSets.flatMap((set) => set.rows.map((item) => item.id)));
  const looseShipLines = selectedShipLines.filter((item) => !selectedShipSetIds.has(item.id));

  const receiveKeyword = receiveQuery.trim().toLowerCase();
  const selectedReceiveLines = selectedReceiveIds
    .map((id) => receiveRows.find((row) => row.workItemId === id))
    .filter((row): row is (typeof receiveRows)[number] => Boolean(row));
  const receiveSearchResults = receiveRows.filter(
    (row) =>
      !selectedReceiveIds.includes(row.workItemId) &&
      matchesProduct(receiveKeyword, row.workItemName, row.productCode, row.size)
  );
  const receiveSearchSets = setsFrom(receiveSearchResults, (row) => productFamily(row.productCode, row.size));
  const selectedReceiveSets = setsFrom(selectedReceiveLines, (row) => productFamily(row.productCode, row.size));
  const selectedReceiveSetIds = new Set(selectedReceiveSets.flatMap((set) => set.rows.map((row) => row.workItemId)));
  const looseReceiveLines = selectedReceiveLines.filter((row) => !selectedReceiveSetIds.has(row.workItemId));

  const visibleShipments = useMemo(() => {
    const keyword = slipSearch.trim().toLowerCase();
    return shipments.filter((shipment) => {
      if (slipStatus === 'active' && shipment.cancelledAt) return false;
      if (slipStatus === 'cancelled' && !shipment.cancelledAt) return false;
      if (!keyword) return true;
      const haystack = [
        shipment.recipientName,
        shipment.destinationType === 'dealer' ? 'đại lý' : 'khách ngoài',
        ...shipment.items.map((item) => `${item.workItemName} ${item.productCode || ''} ${item.size || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });
  }, [shipments, slipSearch, slipStatus]);

  const visibleReceipts = useMemo(() => {
    const keyword = receiptSearch.trim().toLowerCase();
    return receipts.filter((receipt) => {
      if (receiptStatus === 'active' && receipt.cancelledAt) return false;
      if (receiptStatus === 'cancelled' && !receipt.cancelledAt) return false;
      if (!keyword) return true;
      const haystack = [
        receipt.dealerName,
        ...receipt.items.map((item) => `${item.workItemName} ${item.productCode || ''} ${item.size || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(keyword);
    });
  }, [receipts, receiptSearch, receiptStatus]);

  const shipmentGroups = useMemo(() => groupByDate(visibleShipments, (shipment) => shipment.shippedAt), [visibleShipments]);
  const receiptGroups = useMemo(() => groupByDate(visibleReceipts, (receipt) => receipt.receivedAt), [visibleReceipts]);

  const balanceGroups = useMemo(() => {
    const keyword = balanceSearch.trim().toLowerCase();
    const rows = balances.filter((row) => {
      if (!keyword) return true;
      return `${row.dealerName} ${row.workItemName} ${row.productCode || ''} ${row.size || ''}`.toLowerCase().includes(keyword);
    });
    const groups = new Map<string, { dealerName: string; rows: DealerBalance[] }>();
    for (const row of rows) {
      const group = groups.get(row.dealerKey) || { dealerName: row.dealerName, rows: [] };
      group.rows.push(row);
      groups.set(row.dealerKey, group);
    }
    return Array.from(groups.entries());
  }, [balances, balanceSearch]);

  const resetShipPicker = () => {
    setShipQuery('');
    setSelectedShipIds([]);
    setShipQty({});
    setShipSetQty({});
  };

  const openShip = () => {
    setFormError(null);
    setEditingShipmentId(null);
    setShippedAt(today());
    setDestinationType('customer');
    setRecipientName('');
    setRecipientPhone('');
    setSelectedDealerId('');
    setDealerQuery('');
    setShipNote('');
    resetShipPicker();
    setShipOpen(true);
  };

  const syncShipDestination = (ids: string[]) => {
    if (editingShipmentId) return;
    const items = ids
      .map((id) => stock.find((item) => item.id === id))
      .filter((item): item is ShipmentStockItem => Boolean(item));
    if (items.length === 0) {
      setDestinationType('customer');
      setRecipientName('');
      setRecipientPhone('');
      setSelectedDealerId('');
      setDealerQuery('');
      return;
    }
    if (items.every((item) => item.fulfillmentType === 'internal')) {
      setDestinationType('dealer');
      setRecipientName('');
      setRecipientPhone('');
      return;
    }
    setDestinationType('customer');
    setSelectedDealerId('');
    setDealerQuery('');
    const customer = items.find((item) => item.customerId);
    setRecipientName(customer?.customerName || '');
    setRecipientPhone(customer?.customerPhone || '');
  };

  const openEditShipment = (shipment: Shipment) => {
    setFormError(null);
    setEditingShipmentId(shipment.id);
    setShippedAt(shipment.shippedAt);
    setDestinationType(shipment.destinationType);
    const editCustomer = shipment.items
      .map((item) => stock.find((row) => row.id === item.workItemId))
      .find((row) => row?.customerId);
    setRecipientName(editCustomer?.customerName || shipment.recipientName);
    setRecipientPhone(editCustomer?.customerPhone || shipment.recipientPhone || '');
    setSelectedDealerId('');
    setDealerQuery(shipment.destinationType === 'dealer' ? shipment.recipientName : '');
    setShipNote(shipment.note || '');
    setShipQuery('');
    setSelectedShipIds(shipment.items.map((item) => item.workItemId));
    setShipQty(Object.fromEntries(shipment.items.map((item) => [item.workItemId, String(item.quantity)])));
    setShipSetQty({});
    setShipOpen(true);
  };

  const openReceive = () => {
    setFormError(null);
    setEditingReceiptId(null);
    setReceivedAt(today());
    setDealerName(dealerOptions[0]?.[1] || '');
    setReceiveNote('');
    setReceiveQuery('');
    setSelectedReceiveIds([]);
    setReceiveQty({});
    setReceiveSetQty({});
    setReceiveOpen(true);
  };

  const selectedDealer = dealers.find((dealer) => dealer.id === selectedDealerId);

  const chooseDealer = (dealerId: string) => {
    const dealer = dealers.find((item) => item.id === dealerId);
    setSelectedDealerId(dealerId);
    setRecipientName(dealer?.name || '');
    setRecipientPhone(dealer?.phone || '');
  };

  const shipRemaining = (item: ShipmentStockItem) => item.quantityRemaining + (editingShipQty.get(item.id) || 0);

  const addShipIds = (ids: string[]) => {
    const nextIds = [...selectedShipIds, ...ids.filter((id) => !selectedShipIds.includes(id))];
    const nextItems = nextIds
      .map((id) => stock.find((item) => item.id === id))
      .filter((item): item is ShipmentStockItem => Boolean(item));
    const issue = shipmentSelectionIssue(nextItems);
    if (issue) {
      setFormError(issue);
      return;
    }
    setFormError(null);
    setSelectedShipIds(nextIds);
    syncShipDestination(nextIds);
    setShipQuery('');
  };

  const addShipLine = (id: string) => {
    addShipIds([id]);
  };

  const addShipSet = (family: string) => {
    const ids = shipSearchResults
      .filter((item) => productFamily(item.productCode, item.size) === family)
      .map((item) => item.id);
    addShipIds(ids);
  };

  const removeShipLine = (id: string) => {
    const nextIds = selectedShipIds.filter((itemId) => itemId !== id);
    setSelectedShipIds(nextIds);
    setFormError(null);
    syncShipDestination(nextIds);
    setShipQty((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const removeShipSet = (ids: string[]) => {
    const nextIds = selectedShipIds.filter((itemId) => !ids.includes(itemId));
    setSelectedShipIds(nextIds);
    setFormError(null);
    syncShipDestination(nextIds);
    setShipQty((current) => {
      const next = { ...current };
      for (const id of ids) delete next[id];
      return next;
    });
  };

  const applyShipSet = (family: string, ids: string[]) => {
    const quantity = Number(shipSetQty[family]);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setFormError('Nhập số bộ cần xuất');
      return;
    }
    setFormError(null);
    setShipQty((current) => {
      const next = { ...current };
      for (const id of ids) next[id] = String(quantity);
      return next;
    });
  };

  const addReceiveLine = (id: string) => {
    setSelectedReceiveIds((current) => (current.includes(id) ? current : [...current, id]));
    setReceiveQuery('');
  };

  const addReceiveSet = (family: string) => {
    const ids = receiveSearchResults
      .filter((row) => productFamily(row.productCode, row.size) === family)
      .map((row) => row.workItemId);
    setSelectedReceiveIds((current) => [...current, ...ids.filter((id) => !current.includes(id))]);
    setReceiveQuery('');
  };

  const removeReceiveLine = (id: string) => {
    setSelectedReceiveIds((current) => current.filter((itemId) => itemId !== id));
    setReceiveQty((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const removeReceiveSet = (ids: string[]) => {
    setSelectedReceiveIds((current) => current.filter((itemId) => !ids.includes(itemId)));
    setReceiveQty((current) => {
      const next = { ...current };
      for (const id of ids) delete next[id];
      return next;
    });
  };

  const applyReceiveSet = (family: string, ids: string[]) => {
    const quantity = Number(receiveSetQty[family]);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      setFormError('Nhập số bộ cần nhập');
      return;
    }
    setFormError(null);
    setReceiveQty((current) => {
      const next = { ...current };
      for (const id of ids) next[id] = String(quantity);
      return next;
    });
  };

  const selectedShipItems = selectedShipLines
    .map((item) => ({ item, quantity: Number(shipQty[item.id]) }))
    .filter((row) => Number.isFinite(row.quantity) && row.quantity > 0);

  const selectedReceiveItems = selectedReceiveLines
    .map((row) => ({ row, quantity: Number(receiveQty[row.workItemId]) }))
    .filter((entry) => Number.isFinite(entry.quantity) && entry.quantity > 0);

  const shipSelectedTotal = selectedShipItems.reduce((sum, row) => sum + row.quantity, 0);
  const receiveSelectedTotal = selectedReceiveItems.reduce((sum, row) => sum + row.quantity, 0);

  const submitShip = async () => {
    setFormError(null);
    if (selectedShipIds.length === 0 || selectedShipItems.length !== selectedShipIds.length) {
      setFormError('Chọn mã và nhập số lượng xuất');
      return;
    }
    const issue = shipmentSelectionIssue(selectedShipLines);
    if (issue) {
      setFormError(issue);
      return;
    }
    const shipDestination: DestinationType = selectedShipLines.every((item) => item.fulfillmentType === 'internal')
      ? 'dealer'
      : 'customer';
    const lockedCustomer = selectedShipLines.find((item) => item.customerId);
    if (shipDestination === 'dealer' && !editingShipmentId) {
      if (dealers.length === 0) {
        setFormError('Chưa có đại lý. Thêm đại lý ở Xưởng thủ công trước khi xuất khung.');
        return;
      }
      if (!selectedDealerId) {
        setFormError('Chọn đại lý đã cấu hình');
        return;
      }
    } else if (shipDestination === 'customer' && !lockedCustomer && !recipientName.trim()) {
      setFormError('Sản phẩm chưa chọn khách. Chọn khách trên sản phẩm trước khi xuất.');
      return;
    }
    setSaving(true);
    try {
      const payloadDestination = editingShipmentId
        ? destinationType
        : selectedShipLines.every((item) => item.fulfillmentType === 'internal')
          ? 'dealer'
          : 'customer';
      const payloadCustomer = selectedShipLines.find((item) => item.customerId);
      const payload = {
        shippedAt,
        destinationType: payloadDestination,
        recipientName: payloadDestination === 'dealer'
          ? selectedDealer?.name || recipientName.trim()
          : payloadCustomer?.customerName || recipientName.trim(),
        recipientPhone: payloadDestination === 'dealer'
          ? selectedDealer?.phone || undefined
          : payloadCustomer?.customerPhone || recipientPhone.trim() || undefined,
        dealerId: payloadDestination === 'dealer' ? selectedDealerId || undefined : undefined,
        note: shipNote.trim() || undefined,
        items: selectedShipItems.map((row) => ({ workItemId: row.item.id, quantity: row.quantity })),
      };
      if (editingShipmentId) await shipmentService.update(editingShipmentId, payload);
      else await shipmentService.create(payload);
      setShipOpen(false);
      setEditingShipmentId(null);
      await loadAll();
      setTab('shipments');
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Không lưu được phiếu xuất');
    } finally {
      setSaving(false);
    }
  };

  const submitReceive = async () => {
    setFormError(null);
    if (!dealerName) {
      setFormError('Chọn đại lý');
      return;
    }
    if (selectedReceiveIds.length === 0 || selectedReceiveItems.length !== selectedReceiveIds.length) {
      setFormError('Chọn mã và nhập số lượng nhận về');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        receivedAt,
        dealerName,
        note: receiveNote.trim() || undefined,
        items: selectedReceiveItems.map((entry) => ({ workItemId: entry.row.workItemId, quantity: entry.quantity })),
      };
      if (editingReceiptId) await shipmentService.updateReceipt(editingReceiptId, payload);
      else await shipmentService.createReceipt(payload);
      setReceiveOpen(false);
      setEditingReceiptId(null);
      await loadAll();
      setTab('balances');
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Không lưu được phiếu nhập');
    } finally {
      setSaving(false);
    }
  };

  const dealerHasReceived = (name: string) =>
    receipts.some((receipt) => !receipt.cancelledAt && receipt.dealerName === name);

  const canEditShipment = (shipment: Shipment) =>
    !shipment.cancelledAt && (shipment.destinationType !== 'dealer' || !dealerHasReceived(shipment.recipientName));

  const canCancelShipment = (shipment: Shipment) => {
    if (shipment.cancelledAt || shipment.destinationType !== 'dealer') return !shipment.cancelledAt;
    return shipment.items.every((item) => {
      const row = balances.find(
        (balance) => balance.dealerName === shipment.recipientName && balance.workItemId === item.workItemId
      );
      if (!row) return true;
      return row.quantityReceived <= row.quantityShipped - item.quantity + 0.0001;
    });
  };

  const cancelShipment = async (id: string) => {
    if (!window.confirm('Hủy phiếu xuất này?')) return;
    try {
      await shipmentService.cancel(id);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không hủy được phiếu xuất');
    }
  };

  const cancelReceipt = async (id: string) => {
    if (!window.confirm('Hủy phiếu nhập này?')) return;
    try {
      await shipmentService.cancelReceipt(id);
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không hủy được phiếu nhập');
    }
  };

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: 'stock', label: 'Còn xuất' },
    { id: 'shipments', label: 'Phiếu xuất' },
    { id: 'receive', label: 'Phiếu nhập' },
    { id: 'balances', label: 'Công nợ' },
  ];

  const stockCountLabel = `${visibleStock.length} mã`;

  const renderThumb = (workItemId: string, name: string) => {
    const url = covers[workItemId];
    return (
      <button
        type="button"
        onClick={() => setPreview({ id: workItemId, name })}
        className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800"
        aria-label={url ? `Xem ảnh ${name}` : `Thêm ảnh ${name}`}
      >
        {url ? (
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="inline-flex h-full w-full items-center justify-center">
            <PhotoIcon className="h-6 w-6" />
          </span>
        )}
      </button>
    );
  };

  const renderSlipLines = (items: ShipmentLine[]) => (
    <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-200">
      {items.map((item) => (
        <li key={item.workItemId} className="flex items-center gap-3">
          {renderThumb(item.workItemId, item.workItemName)}
          <span className="min-w-0 flex-1 break-words">
            <span className="font-semibold">{codeTitle(item.workItemName, item.productCode)}</span>
            <span className="mt-0.5 block text-xs text-slate-500">{codeSubtitle(item.workItemName, item.productCode, item.size)}</span>
          </span>
          <span className="shrink-0 font-semibold">{formatQty(item.quantity)} SP</span>
        </li>
      ))}
    </ul>
  );

  return (
    <Layout>
      <div className="pt-2 lg:pt-6">
        <PageHero
          crumbs={[
            { label: 'Trang chủ', to: isAdmin ? '/dashboard' : undefined },
            { label: 'Xưởng sắt' },
            { label: 'Xuất hàng' },
          ]}
          eyebrow="Xưởng sắt"
          title="Xuất hàng"
          description="Trả khung cho khách ngoài hoặc chuyển đại lý, rồi nhập hàng hoàn thiện về."
          icon={<AppIcon name="shipment" className="h-10 w-10" />}
          actions={
            <>
              <button type="button" onClick={openShip} className={heroPrimaryAction}>
                Xuất khung
              </button>
              <button
                type="button"
                onClick={openReceive}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20 sm:w-auto"
              >
                Nhập hàng về
              </button>
            </>
          }
        />

        {error && <ErrorMessage message={error} />}

        <div className="mb-4 grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-11 rounded-xl px-1 text-xs font-semibold sm:text-sm ${
                tab === item.id
                  ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <LoadingOverlay isLoading={isLoading}>
        {tab === 'stock' && (
          <div className="space-y-3">
            <div className={`${pageSurfaceClass} p-3`}>
              <label className="relative block">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Tìm tên, mã hoặc bộ"
                  className={searchClass}
                />
              </label>
              <div className="mt-3">
                <p className="mb-1.5 text-xs font-semibold text-slate-500">Tình trạng</p>
                <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-900">
                  {[
                    { id: 'remaining', label: 'Còn xuất' },
                    { id: 'done', label: 'Đã hết' },
                    { id: 'all', label: 'Tất cả' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setStockFilter(item.id as typeof stockFilter)}
                      className={`min-h-10 rounded-xl text-xs font-semibold ${
                        stockFilter === item.id ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-700 dark:text-blue-300' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="mt-3 block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-500">Loại hàng</span>
                <select
                  value={channelFilter}
                  onChange={(event) => setChannelFilter(event.target.value as typeof channelFilter)}
                  className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base text-slate-800 outline-none focus:border-blue-400 focus:bg-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                >
                  <option value="all">Mọi loại</option>
                  <option value="customer">Khách ngoài</option>
                  <option value="internal">Nội bộ</option>
                </select>
              </label>
              <p className="mt-3 text-xs font-semibold text-slate-500">{stockCountLabel}</p>
            </div>

            {visibleStock.length === 0 ? (
              <div className={`${pageSurfaceClass} px-4 py-8 text-center text-sm text-slate-500`}>Chưa có sản phẩm phù hợp.</div>
            ) : (
              <div className={`${pageSurfaceClass} divide-y divide-slate-100 overflow-hidden dark:divide-slate-700`}>
                {stockBlocks.map((block) => {
                  if (block.kind === 'set') {
                    const open = expandedStockSet === block.family;
                    const remaining = Math.min(...block.rows.map((item) => item.quantityRemaining));
                    const channel = setChannelLabel(block.rows);
                    return (
                      <article key={block.family}>
                        <button
                          type="button"
                          onClick={() => setExpandedStockSet(open ? null : block.family)}
                          className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5 text-left"
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">Bộ {block.family}</span>
                            <span className="mt-0.5 block truncate text-xs text-slate-500">
                              {[`Cỡ ${familySizes(block.rows)}`, `${block.rows.length} mã`, channel].filter(Boolean).join(' · ')}
                            </span>
                          </span>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${remaining > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                            Còn bộ {formatQty(remaining)}
                          </span>
                        </button>
                        {open && (
                          <div className="border-t border-slate-100 dark:border-slate-700">
                            {block.rows.map((item) => {
                              const sizeOpen = expandedStockId === item.id;
                              return (
                                <div key={item.id}>
                                  <div className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5">
                                    {renderThumb(item.id, item.name)}
                                    <button
                                      type="button"
                                      onClick={() => setExpandedStockId(sizeOpen ? null : item.id)}
                                      className="min-w-0 flex-1 text-left"
                                    >
                                      <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                                        {codeTitle(item.name, item.productCode)}
                                      </span>
                                      <span className="mt-0.5 block truncate text-xs text-slate-500">
                                        {codeSubtitle(item.name, item.productCode, item.size)}
                                      </span>
                                    </button>
                                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${item.quantityRemaining > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                                      Còn {formatQty(item.quantityRemaining)}
                                    </span>
                                  </div>
                                  {sizeOpen && (
                                    <div className="grid grid-cols-3 gap-2 px-3 pb-3 text-center text-xs">
                                      <div className="rounded-2xl bg-slate-50 px-2 py-2 dark:bg-slate-900">
                                        <p className="text-slate-500">Đã làm</p>
                                        <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{formatQty(item.quantityMade)}</p>
                                      </div>
                                      <div className="rounded-2xl bg-slate-50 px-2 py-2 dark:bg-slate-900">
                                        <p className="text-slate-500">Đã xuất</p>
                                        <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{formatQty(item.quantityShipped)}</p>
                                      </div>
                                      <div className="rounded-2xl bg-slate-50 px-2 py-2 dark:bg-slate-900">
                                        <p className="text-slate-500">Cần làm</p>
                                        <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{formatQty(item.totalQuantity)}</p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </article>
                    );
                  }

                  const item = block.item;
                  const open = expandedStockId === item.id;
                  const subtitle = codeSubtitle(item.name, item.productCode, item.size);
                  return (
                    <article key={item.id}>
                      <div className="flex min-h-14 w-full items-center gap-3 px-3 py-2.5">
                        {renderThumb(item.id, item.name)}
                        <button
                          type="button"
                          onClick={() => setExpandedStockId(open ? null : item.id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {codeTitle(item.name, item.productCode)}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-slate-500">
                            {[subtitle, stockChannelText(item)].filter(Boolean).join(' · ')}
                          </span>
                        </button>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${item.quantityRemaining > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                          Còn {formatQty(item.quantityRemaining)}
                        </span>
                      </div>
                      {open && (
                        <div className="grid grid-cols-3 gap-2 px-3 pb-3 text-center text-xs">
                          <div className="rounded-2xl bg-slate-50 px-2 py-2 dark:bg-slate-900">
                            <p className="text-slate-500">Đã làm</p>
                            <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{formatQty(item.quantityMade)}</p>
                          </div>
                          <div className="rounded-2xl bg-slate-50 px-2 py-2 dark:bg-slate-900">
                            <p className="text-slate-500">Đã xuất</p>
                            <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{formatQty(item.quantityShipped)}</p>
                          </div>
                          <div className="rounded-2xl bg-slate-50 px-2 py-2 dark:bg-slate-900">
                            <p className="text-slate-500">Cần làm</p>
                            <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">{formatQty(item.totalQuantity)}</p>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'shipments' && (
          <div className="space-y-3">
            <div className={`${pageSurfaceClass} p-3`}>
              <label className="relative block">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={slipSearch}
                  onChange={(event) => setSlipSearch(event.target.value)}
                  placeholder="Tìm đại lý, khách hoặc mã"
                  className={searchClass}
                />
              </label>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {statusFilters.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSlipStatus(item.id)}
                    className={`min-h-10 rounded-xl text-xs font-semibold ${
                      slipStatus === item.id ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs font-semibold text-slate-500">{visibleShipments.length} phiếu xuất</p>
            </div>
            {visibleShipments.length === 0 ? (
              <div className={`${pageSurfaceClass} px-4 py-8 text-center text-sm text-slate-500`}>
                {shipments.length === 0 ? 'Chưa có phiếu xuất.' : 'Không có phiếu xuất phù hợp.'}
              </div>
            ) : (
              shipmentGroups.map((group) => (
                <section key={group.date} className="space-y-2">
                  <p className="px-1 text-xs font-semibold text-slate-500">{formatDate(group.date)}</p>
                  {group.rows.map((shipment) => (
                    <article key={shipment.id} className={`${pageSurfaceClass} p-3 ${shipment.cancelledAt ? 'opacity-70' : ''}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{shipment.recipientName}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {shipment.destinationType === 'dealer' ? 'Đại lý' : 'Khách ngoài'} · {shipment.items.length} mã · {formatQty(lineTotal(shipment.items))} SP
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {shipment.createdByName || 'Chưa rõ'} · {formatDateTime(shipment.createdAt) || 'Chưa rõ'}
                          </p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${shipment.cancelledAt ? 'bg-rose-50 text-rose-700' : 'bg-sky-50 text-sky-700'}`}>
                          {shipment.cancelledAt ? 'Đã hủy' : 'Đã xuất'}
                        </span>
                      </div>
                      {renderSlipLines(shipment.items)}
                      {shipment.note && <p className="mt-2 text-xs text-slate-500">{shipment.note}</p>}
                      {!shipment.cancelledAt && shipment.destinationType === 'dealer' && dealerHasReceived(shipment.recipientName) && (
                        <p className="mt-3 text-sm text-slate-500">Đại lý đã nhập hàng về, không sửa được phiếu xuất này.</p>
                      )}
                      {isAdmin && !shipment.cancelledAt && !canCancelShipment(shipment) && (
                        <p className="mt-2 text-sm text-slate-500">Đã nhập hàng về, không hủy được phiếu xuất này.</p>
                      )}
                      {(canEditShipment(shipment) || (isAdmin && !shipment.cancelledAt && canCancelShipment(shipment))) && (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {canEditShipment(shipment) && (
                            <button type="button" onClick={() => openEditShipment(shipment)} className="min-h-11 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-700 dark:border-slate-600 dark:text-slate-200">
                              Sửa phiếu
                            </button>
                          )}
                          {isAdmin && !shipment.cancelledAt && canCancelShipment(shipment) && (
                            <button type="button" onClick={() => cancelShipment(shipment.id)} className="min-h-11 rounded-2xl border border-rose-200 text-sm font-semibold text-rose-700">
                              Hủy phiếu
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </section>
              ))
            )}
          </div>
        )}

        {tab === 'receive' && (
          <div className="space-y-3">
            <div className={`${pageSurfaceClass} p-3`}>
              <label className="relative block">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={receiptSearch}
                  onChange={(event) => setReceiptSearch(event.target.value)}
                  placeholder="Tìm đại lý hoặc mã"
                  className={searchClass}
                />
              </label>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {statusFilters.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setReceiptStatus(item.id)}
                    className={`min-h-10 rounded-xl text-xs font-semibold ${
                      receiptStatus === item.id ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' : 'bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs font-semibold text-slate-500">{visibleReceipts.length} phiếu nhập</p>
            </div>
            {visibleReceipts.length === 0 ? (
              <div className={`${pageSurfaceClass} px-4 py-8 text-center text-sm text-slate-500`}>
                {receipts.length === 0 ? 'Chưa có phiếu nhập.' : 'Không có phiếu nhập phù hợp.'}
              </div>
            ) : (
              receiptGroups.map((group) => (
                <section key={group.date} className="space-y-2">
                  <p className="px-1 text-xs font-semibold text-slate-500">{formatDate(group.date)}</p>
                  {group.rows.map((receipt) => (
                    <article key={receipt.id} className={`${pageSurfaceClass} p-3 ${receipt.cancelledAt ? 'opacity-70' : ''}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{receipt.dealerName}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {receipt.items.length} mã · {formatQty(lineTotal(receipt.items))} SP
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {receipt.createdByName || 'Chưa rõ'} · {formatDateTime(receipt.createdAt) || 'Chưa rõ'}
                          </p>
                        </div>
                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${receipt.cancelledAt ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                          {receipt.cancelledAt ? 'Đã hủy' : 'Đã nhập'}
                        </span>
                      </div>
                      {renderSlipLines(receipt.items)}
                      {receipt.note && <p className="mt-2 text-xs text-slate-500">{receipt.note}</p>}
                      {!receipt.cancelledAt && (
                        <p className="mt-3 text-sm text-slate-500">Đã nhập hàng về, không sửa được phiếu nhập này.</p>
                      )}
                      {isAdmin && !receipt.cancelledAt && (
                        <button type="button" onClick={() => cancelReceipt(receipt.id)} className="mt-3 min-h-11 w-full rounded-2xl border border-rose-200 text-sm font-semibold text-rose-700">
                          Hủy phiếu
                        </button>
                      )}
                    </article>
                  ))}
                </section>
              ))
            )}
          </div>
        )}

        {tab === 'balances' && (
          <div className="space-y-3">
            <label className="relative block">
              <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                value={balanceSearch}
                onChange={(event) => setBalanceSearch(event.target.value)}
                placeholder="Tìm đại lý hoặc mã"
                className={searchClass}
              />
            </label>
            {balanceGroups.length === 0 ? (
              <div className={`${pageSurfaceClass} px-4 py-8 text-center text-sm text-slate-500`}>
                {balances.length === 0 ? 'Chưa có khung chuyển cho đại lý.' : 'Không tìm thấy công nợ.'}
              </div>
            ) : (
              balanceGroups.map(([dealerKey, group]) => (
                <section key={dealerKey} className={`${pageSurfaceClass} overflow-hidden`}>
                  <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-700">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{group.dealerName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{group.rows.length} mã</p>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-700">
                    {group.rows.map((row) => (
                      <div key={row.workItemId} className="px-3 py-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            {renderThumb(row.workItemId, row.workItemName)}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{codeTitle(row.workItemName, row.productCode)}</p>
                              <p className="mt-0.5 truncate text-xs text-slate-500">{codeSubtitle(row.workItemName, row.productCode, row.size)}</p>
                            </div>
                          </div>
                          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${row.quantityOutstanding > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                            {row.quantityOutstanding > 0 ? `Còn ${formatQty(row.quantityOutstanding)}` : 'Đã khớp'}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          Xuất {formatQty(row.quantityShipped)} · Nhập {formatQty(row.quantityReceived)} · Chưa về {formatQty(row.quantityOutstanding)}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        )}
        </LoadingOverlay>
      </div>

      {shipOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white dark:bg-slate-900 sm:max-w-lg sm:rounded-3xl">
            <div className="flex items-center justify-between px-4 pt-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{editingShipmentId ? 'Sửa phiếu xuất' : 'Xuất khung'}</h2>
              <button type="button" onClick={() => { setShipOpen(false); setEditingShipmentId(null); }} aria-label="Đóng">
                <XMarkIcon className="h-6 w-6 text-slate-500" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
              {formError && <p className="mt-3 rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
              <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Ngày xuất
                <input type="date" value={shippedAt} onChange={(event) => setShippedAt(event.target.value)} className={fieldClass} />
              </label>
              {selectedShipIds.length === 0 && !editingShipmentId ? (
                <p className="mt-3 rounded-2xl bg-slate-50 px-3 py-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Chọn mã bên dưới. Hàng nội bộ xuất cho đại lý. Hàng khách ngoài lấy sẵn tên khách trên sản phẩm.
                </p>
              ) : destinationType === 'dealer' && (editingShipmentId || selectedDealerId) ? (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-800">
                  <div>
                    <p className="text-xs font-semibold text-slate-500">Xuất cho đại lý</p>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{recipientName}</p>
                  </div>
                  {!editingShipmentId && (
                    <button type="button" onClick={() => { setSelectedDealerId(''); setDealerQuery(''); setRecipientName(''); }} className="text-sm font-semibold text-blue-700">
                      Đổi
                    </button>
                  )}
                </div>
              ) : destinationType === 'dealer' ? (
                <>
                  <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Đại lý
                    <input
                      value={dealerQuery}
                      onChange={(event) => setDealerQuery(event.target.value)}
                      placeholder="Tìm tên, số điện thoại hoặc địa chỉ"
                      className={fieldClass}
                    />
                  </label>
                  {dealers.length > 0 && (
                    <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-2xl border border-slate-200 p-1 dark:border-slate-700">
                      {filteredDealers.length === 0 ? (
                        <p className="px-3 py-3 text-sm text-slate-500">Không tìm thấy đại lý.</p>
                      ) : (
                        filteredDealers.map((dealer) => (
                          <button
                            key={dealer.id}
                            type="button"
                            onClick={() => {
                              chooseDealer(dealer.id);
                              setDealerQuery(dealer.name);
                            }}
                            className="flex min-h-12 w-full flex-col items-start rounded-xl px-3 py-2 text-left text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800"
                          >
                            <span className="text-sm font-semibold">{dealer.name}</span>
                            <span className="text-xs text-slate-500">
                              {[dealer.phone, dealer.address].filter(Boolean).join(' · ') || 'Chưa có số điện thoại hoặc địa chỉ'}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                  {dealers.length === 0 && (
                    <p className="mt-2 text-sm text-amber-700">Chưa có đại lý. Thêm đại lý ở Xưởng thủ công trước khi xuất khung.</p>
                  )}
                </>
              ) : selectedShipLines.some((item) => item.customerId) ? (
                <div className="mt-3 rounded-2xl bg-slate-50 px-3 py-3 dark:bg-slate-800">
                  <p className="text-xs font-semibold text-slate-500">Khách ngoài</p>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {selectedShipLines.find((item) => item.customerId)?.customerName || recipientName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedShipLines.find((item) => item.customerId)?.customerPhone || recipientPhone || 'Chưa có số điện thoại'}
                  </p>
                </div>
              ) : (
                <>
                  <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Tên khách hàng
                    <input value={recipientName} onChange={(event) => setRecipientName(event.target.value)} className={fieldClass} />
                  </label>
                  <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                    Số điện thoại
                    <input value={recipientPhone} onChange={(event) => setRecipientPhone(event.target.value)} className={fieldClass} />
                  </label>
                </>
              )}

              <div className="mt-4">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Mã trong phiếu</p>
                {selectedShipLines.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">Chưa chọn mã. Tìm mã hoặc bộ bên dưới rồi bấm để thêm.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {selectedShipSets.map((set) => {
                      const setRemaining = Math.min(...set.rows.map((item) => shipRemaining(item)));
                      const ids = set.rows.map((item) => item.id);
                      return (
                        <div key={set.family} className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-900 dark:bg-blue-950/30">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Bộ {set.family}</p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                Cỡ {familySizes(set.rows)} · Còn bộ {formatQty(setRemaining)}
                              </p>
                            </div>
                            <button type="button" onClick={() => removeShipSet(ids)} className="text-xs font-semibold text-rose-700">
                              Bỏ bộ
                            </button>
                          </div>
                          <div className="mt-2 flex gap-2">
                            <input
                              inputMode="decimal"
                              value={shipSetQty[set.family] || ''}
                              onChange={(event) => setShipSetQty((current) => ({ ...current, [set.family]: event.target.value }))}
                              placeholder="Số bộ"
                              aria-label={`Số bộ xuất ${set.family}`}
                              className="min-h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-base outline-none focus:border-blue-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => applyShipSet(set.family, ids)}
                              className="min-h-11 shrink-0 rounded-2xl bg-blue-600 px-3 text-sm font-semibold text-white"
                            >
                              Áp dụng
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShipSetQty((current) => ({ ...current, [set.family]: String(setRemaining) }));
                                setShipQty((current) => {
                                  const next = { ...current };
                                  for (const id of ids) next[id] = String(setRemaining);
                                  return next;
                                });
                              }}
                              className="min-h-11 shrink-0 rounded-2xl bg-white px-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              Hết bộ
                            </button>
                          </div>
                          <div className="mt-2 space-y-2">
                            {set.rows.map((item) => (
                              <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex min-w-0 items-start gap-3">
                                    {renderThumb(item.id, item.name)}
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{codeTitle(item.name, item.productCode)}</p>
                                      <p className="mt-0.5 text-xs text-slate-500">
                                        {[codeSubtitle(item.name, item.productCode, item.size), `Còn xuất ${formatQty(shipRemaining(item))}`].filter(Boolean).join(' · ')}
                                      </p>
                                    </div>
                                  </div>
                                  <button type="button" onClick={() => removeShipLine(item.id)} className="text-xs font-semibold text-rose-700">
                                    Bỏ
                                  </button>
                                </div>
                                <div className="mt-2 flex gap-2">
                                  <input
                                    inputMode="decimal"
                                    value={shipQty[item.id] || ''}
                                    onChange={(event) => setShipQty((current) => ({ ...current, [item.id]: event.target.value }))}
                                    placeholder="Số lượng"
                                    aria-label={`Số lượng xuất ${codeTitle(item.name, item.productCode)}`}
                                    className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base outline-none focus:border-blue-400 focus:bg-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShipQty((current) => ({ ...current, [item.id]: String(shipRemaining(item)) }))}
                                    className="min-h-11 shrink-0 rounded-2xl bg-slate-100 px-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                  >
                                    Hết
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {looseShipLines.map((item) => (
                      <div key={item.id} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            {renderThumb(item.id, item.name)}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{codeTitle(item.name, item.productCode)}</p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {[codeSubtitle(item.name, item.productCode, item.size), `Còn xuất ${formatQty(shipRemaining(item))}`].filter(Boolean).join(' · ')}
                              </p>
                            </div>
                          </div>
                          <button type="button" onClick={() => removeShipLine(item.id)} className="text-xs font-semibold text-rose-700">
                            Bỏ
                          </button>
                        </div>
                        <div className="mt-2 flex gap-2">
                          <input
                            inputMode="decimal"
                            value={shipQty[item.id] || ''}
                            onChange={(event) => setShipQty((current) => ({ ...current, [item.id]: event.target.value }))}
                            placeholder="Số lượng"
                            aria-label={`Số lượng xuất ${codeTitle(item.name, item.productCode)}`}
                            className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base outline-none focus:border-blue-400 focus:bg-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setShipQty((current) => ({ ...current, [item.id]: String(shipRemaining(item)) }))}
                            className="min-h-11 shrink-0 rounded-2xl bg-slate-100 px-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Hết
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="relative mt-4 block">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={shipQuery}
                  onChange={(event) => setShipQuery(event.target.value)}
                  placeholder="Tìm mã, tên hoặc bộ"
                  className={searchClass}
                />
              </label>
              <div className="mt-2 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                {shippable.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">
                    {editingShipmentId
                      ? destinationType === 'dealer' ? 'Chưa có khung nội bộ còn để xuất.' : 'Chưa có khung khách ngoài còn để xuất.'
                      : 'Chưa có khung còn để xuất.'}
                  </p>
                ) : shipSearchResults.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">Không còn mã phù hợp.</p>
                ) : (
                  <>
                  {shipSearchSets.map((set) => (
                    <button
                      key={`ship-set-${set.family}`}
                      type="button"
                      onClick={() => addShipSet(set.family)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-b-0 dark:border-slate-700"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-blue-800 dark:text-blue-200">Bộ {set.family}</span>
                        <span className="block truncate text-xs text-slate-500">Cỡ {familySizes(set.rows)} · {set.rows.length} mã</span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-blue-700">Còn bộ {formatQty(Math.min(...set.rows.map((item) => shipRemaining(item))))}</span>
                    </button>
                  ))}
                  {shipSearchResults.map((item) => (
                    <div key={item.id} className="flex items-center gap-2 border-b border-slate-100 px-2 py-2 last:border-b-0 dark:border-slate-700">
                      {renderThumb(item.id, item.name)}
                      <button
                        type="button"
                        onClick={() => addShipLine(item.id)}
                        className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{codeTitle(item.name, item.productCode)}</span>
                          <span className="block truncate text-xs text-slate-500">{[codeSubtitle(item.name, item.productCode, item.size), stockChannelText(item)].filter(Boolean).join(' · ')}</span>
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-emerald-700">Còn {formatQty(shipRemaining(item))}</span>
                      </button>
                    </div>
                  ))}
                  </>
                )}
              </div>

              <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Ghi chú
                <input value={shipNote} onChange={(event) => setShipNote(event.target.value)} className={fieldClass} />
              </label>
            </div>
            <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-700">
              <p className="mb-2 text-xs font-semibold text-slate-500">
                {selectedShipIds.length} mã · {formatQty(shipSelectedTotal)} SP
              </p>
              <button type="button" disabled={saving} onClick={submitShip} className="min-h-12 w-full rounded-2xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? 'Đang lưu...' : editingShipmentId ? 'Lưu thay đổi' : 'Lưu phiếu xuất'}
              </button>
            </div>
          </div>
        </div>
      )}

      {receiveOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
          <div className="flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white dark:bg-slate-900 sm:max-w-lg sm:rounded-3xl">
            <div className="flex items-center justify-between px-4 pt-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{editingReceiptId ? 'Sửa phiếu nhập' : 'Nhập hàng hoàn thiện'}</h2>
              <button type="button" onClick={() => { setReceiveOpen(false); setEditingReceiptId(null); }} aria-label="Đóng">
                <XMarkIcon className="h-6 w-6 text-slate-500" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
              {formError && <p className="mt-3 rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{formError}</p>}
              <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Ngày nhập
                <input type="date" value={receivedAt} onChange={(event) => setReceivedAt(event.target.value)} className={fieldClass} />
              </label>
              <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Đại lý
                <select
                  value={dealerName}
                  disabled={Boolean(editingReceiptId)}
                  onChange={(event) => {
                    setDealerName(event.target.value);
                    setReceiveQuery('');
                    setSelectedReceiveIds([]);
                    setReceiveQty({});
                    setReceiveSetQty({});
                  }}
                  className={fieldClass}
                >
                  <option value="">Chọn đại lý</option>
                  {dealerOptions.map(([key, name]) => (
                    <option key={key} value={name}>{name}</option>
                  ))}
                </select>
              </label>

              <div className="mt-4">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Mã nhập về</p>
                {selectedReceiveLines.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">Chưa chọn mã. Tìm mã hoặc bộ còn nợ rồi bấm để thêm.</p>
                ) : (
                  <div className="mt-2 space-y-2">
                    {selectedReceiveSets.map((set) => {
                      const setRemaining = Math.min(...set.rows.map((row) => row.quantityOutstanding));
                      const ids = set.rows.map((row) => row.workItemId);
                      return (
                        <div key={set.family} className="rounded-2xl border border-blue-200 bg-blue-50/60 p-3 dark:border-blue-900 dark:bg-blue-950/30">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Bộ {set.family}</p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                Cỡ {familySizes(set.rows)} · Còn bộ {formatQty(setRemaining)}
                              </p>
                            </div>
                            <button type="button" onClick={() => removeReceiveSet(ids)} className="text-xs font-semibold text-rose-700">
                              Bỏ bộ
                            </button>
                          </div>
                          <div className="mt-2 flex gap-2">
                            <input
                              inputMode="decimal"
                              value={receiveSetQty[set.family] || ''}
                              onChange={(event) => setReceiveSetQty((current) => ({ ...current, [set.family]: event.target.value }))}
                              placeholder="Số bộ"
                              aria-label={`Số bộ nhập ${set.family}`}
                              className="min-h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-base outline-none focus:border-blue-400 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                            />
                            <button
                              type="button"
                              onClick={() => applyReceiveSet(set.family, ids)}
                              className="min-h-11 shrink-0 rounded-2xl bg-blue-600 px-3 text-sm font-semibold text-white"
                            >
                              Áp dụng
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReceiveSetQty((current) => ({ ...current, [set.family]: String(setRemaining) }));
                                setReceiveQty((current) => {
                                  const next = { ...current };
                                  for (const id of ids) next[id] = String(setRemaining);
                                  return next;
                                });
                              }}
                              className="min-h-11 shrink-0 rounded-2xl bg-white px-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              Hết bộ
                            </button>
                          </div>
                          <div className="mt-2 space-y-2">
                            {set.rows.map((row) => (
                              <div key={row.workItemId} className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex min-w-0 items-start gap-3">
                                    {renderThumb(row.workItemId, row.workItemName)}
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{codeTitle(row.workItemName, row.productCode)}</p>
                                      <p className="mt-0.5 text-xs text-slate-500">
                                        {[codeSubtitle(row.workItemName, row.productCode, row.size), `Chưa nhập về ${formatQty(row.quantityOutstanding)}`].filter(Boolean).join(' · ')}
                                      </p>
                                    </div>
                                  </div>
                                  <button type="button" onClick={() => removeReceiveLine(row.workItemId)} className="text-xs font-semibold text-rose-700">
                                    Bỏ
                                  </button>
                                </div>
                                <div className="mt-2 flex gap-2">
                                  <input
                                    inputMode="decimal"
                                    value={receiveQty[row.workItemId] || ''}
                                    onChange={(event) => setReceiveQty((current) => ({ ...current, [row.workItemId]: event.target.value }))}
                                    placeholder="Số lượng"
                                    aria-label={`Số lượng nhập ${codeTitle(row.workItemName, row.productCode)}`}
                                    className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base outline-none focus:border-blue-400 focus:bg-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setReceiveQty((current) => ({ ...current, [row.workItemId]: String(row.quantityOutstanding) }))}
                                    className="min-h-11 shrink-0 rounded-2xl bg-slate-100 px-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                  >
                                    Hết
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {looseReceiveLines.map((row) => (
                      <div key={row.workItemId} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            {renderThumb(row.workItemId, row.workItemName)}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{codeTitle(row.workItemName, row.productCode)}</p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {[codeSubtitle(row.workItemName, row.productCode, row.size), `Chưa nhập về ${formatQty(row.quantityOutstanding)}`].filter(Boolean).join(' · ')}
                              </p>
                            </div>
                          </div>
                          <button type="button" onClick={() => removeReceiveLine(row.workItemId)} className="text-xs font-semibold text-rose-700">
                            Bỏ
                          </button>
                        </div>
                        <div className="mt-2 flex gap-2">
                          <input
                            inputMode="decimal"
                            value={receiveQty[row.workItemId] || ''}
                            onChange={(event) => setReceiveQty((current) => ({ ...current, [row.workItemId]: event.target.value }))}
                            placeholder="Số lượng"
                            aria-label={`Số lượng nhập ${codeTitle(row.workItemName, row.productCode)}`}
                            className="min-h-11 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-base outline-none focus:border-blue-400 focus:bg-white dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 sm:text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setReceiveQty((current) => ({ ...current, [row.workItemId]: String(row.quantityOutstanding) }))}
                            className="min-h-11 shrink-0 rounded-2xl bg-slate-100 px-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            Hết
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="relative mt-4 block">
                <MagnifyingGlassIcon className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={receiveQuery}
                  onChange={(event) => setReceiveQuery(event.target.value)}
                  placeholder="Tìm mã hoặc bộ còn nợ"
                  className={searchClass}
                />
              </label>
              <div className="mt-2 max-h-64 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700">
                {receiveRows.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">Đại lý này chưa còn hàng cần nhập về.</p>
                ) : receiveSearchResults.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-slate-500">Không còn mã phù hợp.</p>
                ) : (
                  <>
                  {receiveSearchSets.map((set) => (
                    <button
                      key={`receive-set-${set.family}`}
                      type="button"
                      onClick={() => addReceiveSet(set.family)}
                      className="flex min-h-12 w-full items-center justify-between gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-b-0 dark:border-slate-700"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-blue-800 dark:text-blue-200">Bộ {set.family}</span>
                        <span className="block truncate text-xs text-slate-500">Cỡ {familySizes(set.rows)} · {set.rows.length} mã</span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-blue-700">Còn bộ {formatQty(Math.min(...set.rows.map((row) => row.quantityOutstanding)))}</span>
                    </button>
                  ))}
                  {receiveSearchResults.map((row) => (
                    <div key={row.workItemId} className="flex items-center gap-2 border-b border-slate-100 px-2 py-2 last:border-b-0 dark:border-slate-700">
                      {renderThumb(row.workItemId, row.workItemName)}
                      <button
                        type="button"
                        onClick={() => addReceiveLine(row.workItemId)}
                        className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 text-left"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{codeTitle(row.workItemName, row.productCode)}</span>
                          <span className="block truncate text-xs text-slate-500">{codeSubtitle(row.workItemName, row.productCode, row.size)}</span>
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-amber-700">Còn {formatQty(row.quantityOutstanding)}</span>
                      </button>
                    </div>
                  ))}
                  </>
                )}
              </div>

              <label className="mt-3 block text-sm font-medium text-slate-700 dark:text-slate-200">
                Ghi chú
                <input value={receiveNote} onChange={(event) => setReceiveNote(event.target.value)} className={fieldClass} />
              </label>
            </div>
            <div className="border-t border-slate-200 px-4 py-3 dark:border-slate-700">
              <p className="mb-2 text-xs font-semibold text-slate-500">
                {selectedReceiveIds.length} mã · {formatQty(receiveSelectedTotal)} SP
              </p>
              <button type="button" disabled={saving} onClick={submitReceive} className="min-h-12 w-full rounded-2xl bg-blue-600 text-sm font-semibold text-white disabled:opacity-60">
                {saving ? 'Đang lưu...' : editingReceiptId ? 'Lưu thay đổi' : 'Lưu phiếu nhập'}
              </button>
            </div>
          </div>
        </div>
      )}
      {preview && (
        <ProductMediaPanel
          workItem={preview}
          canDelete={isAdmin}
          currentUserId={user?.id}
          onClose={() => setPreview(null)}
          onChanged={() => void refreshCovers()}
        />
      )}
    </Layout>
  );
};
