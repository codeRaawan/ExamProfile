import React from "react";
import Image from "next/image";

function cn(...classes: Array<string | undefined | null | false>) {
  return classes.filter(Boolean).join(" ");
}

export function ExamProfileLogo({
  size = "md",
  showText = true,
  className,
}: {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}) {
  const imgSize = {
    sm: "h-10 w-10 rounded-[14px]",
    md: "h-12 w-12 rounded-[16px]",
    lg: "h-14 w-14 rounded-[18px]",
  }[size];

  const textSize = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  }[size];

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div
        className={cn(
          "clay-icon-tile overflow-hidden bg-white shrink-0 flex items-center justify-center p-0.5",
          imgSize
        )}
      >
        <Image
          src="/logo.jpg"
          alt="ExamProfile Logo"
          width={56}
          height={56}
          className="h-full w-full object-cover rounded-[12px]"
        />
      </div>
      {showText && (
        <span
          className={cn(
            "font-display font-bold tracking-tight leading-none select-none",
            textSize
          )}
        >
          <span className="text-[#142B50]">Exam</span>
          <span className="bg-gradient-to-r from-[#7357D9] to-[#5a3ec8] bg-clip-text text-transparent">
            Profile
          </span>
        </span>
      )}
    </div>
  );
}
