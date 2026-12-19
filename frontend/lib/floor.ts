export function floorLabel(floorNumber: number | null | undefined): string | null {
  if (floorNumber == null) {
    return null;
  }
  if (floorNumber === 0) {
    return "Ground floor";
  }
  return `Floor ${floorNumber}`;
}
