export const BRAND_LOGO_SRC =
  '/assets/aistudio/file_000000003ffc8211967dbb2e1cc4eeeb_f9714a05.png';

type BrandLogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<BrandLogoSize, string> = {
  xs: 'w-8 h-8 rounded-[22%]',
  sm: 'w-10 h-10 rounded-[22%]',
  md: 'w-14 h-14 rounded-[22%]',
  lg: 'w-20 h-20 rounded-[22%]',
  xl: 'w-28 h-28 rounded-[22%]',
};

export function BrandLogo({
  size = 'sm',
  className = '',
  alt = 'Agriculture for Farmer – Smart Farming Logo',
}: {
  size?: BrandLogoSize;
  className?: string;
  alt?: string;
}) {
  return (
    <div
      className={`aspect-square shrink-0 overflow-hidden bg-[#052D14] ring-1 ring-[#D4AF37]/70 shadow-sm flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-contain scale-[1.03] select-none pointer-events-none"
      />
    </div>
  );
}
