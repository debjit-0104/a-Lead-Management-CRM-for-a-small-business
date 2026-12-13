export default function BrandMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#065F46" />
      <path
        d="M8 11.5C8 10.6716 8.67157 10 9.5 10H22.5C23.3284 10 24 10.6716 24 11.5C24 12.3284 23.3284 13 22.5 13H9.5C8.67157 13 8 12.3284 8 11.5Z"
        fill="#FAF9F6"
      />
      <path
        d="M11 16.5C11 15.6716 11.6716 15 12.5 15H19.5C20.3284 15 21 15.6716 21 16.5C21 17.3284 20.3284 18 19.5 18H12.5C11.6716 18 11 17.3284 11 16.5Z"
        fill="#D1FAE5"
      />
      <path
        d="M14 21.5C14 20.6716 14.6716 20 15.5 20H16.5C17.3284 20 18 20.6716 18 21.5C18 22.3284 17.3284 23 16.5 23H15.5C14.6716 23 14 22.3284 14 21.5Z"
        fill="#6EE7B7"
      />
    </svg>
  );
}
