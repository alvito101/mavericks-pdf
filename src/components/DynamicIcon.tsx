import React from "react";
import * as Icons from "lucide-react";

interface DynamicIconProps {
  name: string;
  className?: string;
  size?: number;
}

export const DynamicIcon = ({ name, className = "", size = 20 }: DynamicIconProps) => {
  const IconComponent = (Icons as any)[name];
  
  if (!IconComponent) {
    return <Icons.File className={className} size={size} />;
  }
  
  return <IconComponent className={className} size={size} />;
};
