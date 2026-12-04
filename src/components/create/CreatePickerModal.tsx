import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, Clapperboard, ImagePlus, Sparkles } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useUIStore } from '@/store/ui.store';

const options = [
  {
    title: 'Post',
    description: 'Share photos, a thought, or a moment from your day.',
    detail: 'Photos and caption',
    icon: ImagePlus,
    to: '/create',
    accent: 'from-[#e7d1a2] via-[#d6b77a] to-[#b28b4e]',
    glow: 'bg-brand/15',
  },
  {
    title: 'Reel',
    description: 'Upload or record a short video with trimming and a cover.',
    detail: 'Vertical video and cover',
    icon: Clapperboard,
    to: '/create/reel',
    accent: 'from-[#8be9db] via-[#55d6c2] to-[#168e83]',
    glow: 'bg-accent/15',
  },
] as const;

export function CreatePickerModal() {
  const navigate = useNavigate();
  const location = useLocation();
  const open = useUIStore((state) => state.createModalOpen);
  const closeCreateModal = useUIStore((state) => state.closeCreateModal);

  // Single source of truth: the store flag. Any route change must dismiss the
  // picker (including Post/Reel switches and browser back/forward) so no stale
  // instance survives navigation. Selection closes synchronously before
  // navigating, so this is safe for that transition as well.
  useEffect(() => {
    closeCreateModal();
  }, [location.key, closeCreateModal]);

  const handleClose = () => {
    closeCreateModal();
  };

  const choose = (to: string) => {
    // Close and commit before routing so the picker unmounts immediately and
    // cannot remain visible on top of the destination page.
    flushSync(() => {
      closeCreateModal();
    });
    navigate(to);
  };

  if (!open) {
    return null;
  }

  return (
    <Modal
      open
      onClose={handleClose}
      title="Create something"
      description="Choose what you want to share with your people."
      size="sm"
    >
      <div className="grid gap-3">
        {options.map((option, index) => {
          const Icon = option.icon;
          return (
            <motion.button
              key={option.title}
              type="button"
              onClick={() => choose(option.to)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.04 + index * 0.06, duration: 0.25 }}
              className="group relative flex items-center gap-4 overflow-hidden rounded-[1.35rem] border border-line bg-surface/55 p-4 text-left outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-brand/35 hover:bg-brand/[0.045] hover:shadow-soft focus-visible:ring-4 focus-visible:ring-brand/20"
            >
              <span
                className={`pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full blur-2xl ${option.glow}`}
                aria-hidden="true"
              />
              <span
                className={`relative flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.15rem] bg-gradient-to-br ${option.accent} text-[#1a140b] shadow-glow`}
              >
                <Icon className="h-6 w-6" strokeWidth={1.8} />
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="font-display text-[1.2rem] text-ink">{option.title}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" />
                </span>
                <span className="mt-1 block text-[12px] leading-relaxed text-muted">
                  {option.description}
                </span>
                <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-brand/15 bg-brand/[0.06] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-brand-deep dark:text-brand">
                  {option.detail}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface/45 px-3 py-2.5 text-[10px] font-semibold text-muted">
        <Sparkles className="h-3.5 w-3.5 text-brand" strokeWidth={1.8} />
        Nothing is published until you choose to share it.
      </div>
    </Modal>
  );
}
