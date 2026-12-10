"use client";

import { InstallApp } from "@/components/pwa/InstallApp";
import { Icon } from "@/components/MenuIcon";

/** Chip "Cài album thành app" trên trang album: biểu tượng là logo studio, mở thẳng vào album */
export function AlbumAppButton({ icon, studio }: { icon: string; studio: string }) {
  return (
    <InstallApp
      brand={{
        name: "album này",
        icon,
        note: `Album sẽ nằm trên màn hình chính với biểu tượng của ${studio}, bấm là mở thẳng album, không cần tìm lại link Zalo.`,
      }}
      render={(open) => (
        <button type="button" onClick={open} className="whitespace-nowrap rounded-full bg-white px-3 py-1 text-stone-700 ring-1 ring-stone-200 hover:text-stone-900">
          <Icon name="install" /> Cài album thành app
        </button>
      )}
    />
  );
}
