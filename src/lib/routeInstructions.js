export function formatVerticalTransitionInstruction({
  tipo,
  destinationStairName,
  destinationBlockName,
}) {
  if (tipo === 'elevador') {
    return `Pegue o elevador para ${destinationBlockName}.`;
  }

  return `Siga pela ${destinationStairName || 'escada conectada'}.`;
}
