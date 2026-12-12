interface EmployeeAvatarProps {
  firstName: string;
  lastName: string;
  publicUrl?: string;
  className?: string;
  textClassName?: string;
}

export const EmployeeAvatar = ({
  firstName,
  lastName,
  publicUrl,
  className = 'h-12 w-12',
  textClassName = 'text-sm',
}: EmployeeAvatarProps) => {
  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();

  if (publicUrl) {
    return (
      <img
        src={publicUrl}
        alt={`${firstName} ${lastName}`}
        className={`${className} rounded-full object-cover bg-blue-600`}
      />
    );
  }

  return (
    <div className={`${className} rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold ${textClassName}`}>
      {initials}
    </div>
  );
};
