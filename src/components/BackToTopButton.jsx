import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

/**
 * 返回頁面最上層按鈕：往下捲動時浮現於左下角，大按鈕好按不遮擋內容
 */
export default function BackToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 120);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="back-to-top-btn no-print"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="返回頁面最上層"
    >
      <ArrowUp size={20} strokeWidth={2.5} />
      <span>返回最上層</span>
    </button>
  );
}
