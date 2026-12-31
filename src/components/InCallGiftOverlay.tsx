import React, { useState } from 'react';
import { Gift, Sparkles, X } from 'lucide-react';
import { useJod } from '../client/JodContext';
import { GiftIcon } from './ui';

interface InCallGiftOverlayProps {
  open: boolean;
  onClose: () => void;
  mode: 'send' | 'received';
  receiverId?: string;
  receiverName?: string;
  context?: 'Call' | 'Live' | 'Chat' | 'Group';
  liveId?: string;
  groupId?: string;
}

export const InCallGiftOverlay: React.FC<InCallGiftOverlayProps> = ({
  open,
  onClose,
  mode,
  receiverId,
  receiverName,
  context = 'Call',
  liveId,
  groupId,
}) => {
  const { db, maleUser, femaleUser, api, notify } = useJod();
  const [selectedGiftId, setSelectedGiftId] = useState<string>(db?.gifts[0]?.id || '');
  const [sending, setSending] = useState(false);

  if (!open || !db) return null;

  const gifts = (db.gifts || []).filter((g) => g.status === 'Active');
  const selectedGift = gifts.find((g) => g.id === selectedGiftId) || gifts[0];
  const coinBalance = maleUser ? Math.floor(maleUser.purchasedCoins + maleUser.bonusCoins) : 0;

  if (mode === 'received') {
    const receivedTxs = (db.giftTransactions || []).filter((tx) => tx.receiverId === femaleUser?.id);
    const totalInr = receivedTxs.reduce((sum, tx) => sum + (tx.creatorRupees || 0), 0);

    return (
      <div
        className="absolute inset-0 z-30 bg-black/40 backdrop-blur-[2px] flex flex-col justify-end animate-in fade-in duration-150"
        onClick={onClose}
      >
        <div
          className="rounded-t-3xl bg-[#1A0533]/85 backdrop-blur-xl border-t border-white/25 px-3.5 py-3 text-white space-y-2.5 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#9B00D7] flex items-center justify-center">
                <Gift className="w-3.5 h-3.5 text-white" />
              </span>
              <div>
                <div className="font-display font-bold text-xs">Received Gifts</div>
                <div className="text-[10.5px] text-white/75">Total earned: ₹{totalInr.toLocaleString('en-IN')}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              aria-label="Close gifts"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {gifts.map((g) => {
              const count = receivedTxs.filter((tx) => tx.giftId === g.id || tx.giftName === g.name).length;
              return (
                <div
                  key={g.id}
                  className="shrink-0 w-[86px] rounded-xl bg-white/10 border border-white/15 px-2 py-2 flex flex-col items-center text-center"
                >
                  <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center mb-1">
                    <GiftIcon icon={g.icon} className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-[10.5px] font-bold truncate w-full">{g.name}</div>
                  <div className="text-[10px] text-pink-200 font-semibold">₹{g.creatorRupees}</div>
                  {count > 0 && (
                    <span className="mt-1 text-[9px] font-bold bg-[#F10082] text-white px-1.5 py-0.5 rounded-full">
                      {count}×
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="absolute inset-0 z-30 bg-black/40 backdrop-blur-[2px] flex flex-col justify-end animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="rounded-t-3xl bg-[#1A0533]/85 backdrop-blur-xl border-t border-white/25 px-3.5 py-3 text-white space-y-2.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#FF0F80] to-[#9B00D7] flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 text-white" />
            </span>
            <div>
              <div className="font-display font-bold text-xs">Send Gift to {receiverName || 'Creator'}</div>
              <div className="text-[10.5px] text-white/80 tabular-nums">
                Balance: {coinBalance.toLocaleString('en-IN')} coins
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Close gifts"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-stretch gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {gifts.map((g) => {
            const active = (selectedGift?.id || '') === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGiftId(g.id)}
                className={`shrink-0 w-[92px] rounded-xl px-2 py-2 border text-center transition cursor-pointer ${
                  active
                    ? 'bg-[#F10082]/35 border-[#FF5CB8] ring-1 ring-[#FF5CB8]/70'
                    : 'bg-white/10 border-white/15 hover:bg-white/15'
                }`}
              >
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center mx-auto mb-1">
                  <GiftIcon icon={g.icon} className="w-3.5 h-3.5" />
                </div>
                <div className="text-[10.5px] font-bold leading-tight truncate">{g.name}</div>
                <div className="text-[10px] text-amber-200 font-semibold mt-0.5">{g.coins} coins</div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={sending || !selectedGift || !receiverId}
          onClick={async () => {
            if (!selectedGift || !receiverId) return;
            if (coinBalance < selectedGift.coins) {
              notify('Insufficient coins for this gift', 'error');
              return;
            }
            setSending(true);
            try {
              await api('/api/gifts/send', {
                method: 'POST',
                body: JSON.stringify({
                  giftId: selectedGift.id,
                  receiverId,
                  context,
                  ...(liveId ? { liveId } : {}),
                  ...(groupId ? { groupId } : {}),
                }),
              });
              notify(`${selectedGift.name} sent to ${receiverName || 'creator'}!`, 'success');
              onClose();
            } catch (err: any) {
              notify(err?.message || 'Unable to send gift', 'error');
            } finally {
              setSending(false);
            }
          }}
          className="mx-auto block w-auto min-w-[190px] max-w-[260px] px-5 py-2 rounded-full bg-gradient-to-r from-[#FF0F80] to-[#9B00D7] text-white font-display font-bold text-xs shadow-lg cursor-pointer disabled:opacity-50"
        >
          {sending
            ? 'Sending…'
            : selectedGift
              ? `Send ${selectedGift.name} • ${selectedGift.coins} coins`
              : 'Select a gift'}
        </button>
      </div>
    </div>
  );
};
