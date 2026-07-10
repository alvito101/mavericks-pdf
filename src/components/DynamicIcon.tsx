import React from "react";
import * as Icons from "lucide-react";

interface DynamicIconProps {
  name: string;
  className?: string;
  size?: number;
}

export const DynamicIcon = ({ name, className = "", size = 20 }: DynamicIconProps) => {
  // Map custom icon names if they don't match Lucide exactly
  let searchName = name;
  if (name === "Signature") {
    searchName = "PenTool"; // Fallback to PenTool if Signature is not available
  }
  
  const IconComponent = (Icons as any)[searchName];
  
  if (!IconComponent) {
    return <Icons.File className={className} size={size} />;
  }
  
  return <IconComponent className={className} size={size} />;
};
