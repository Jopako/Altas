import {
  checkBlockCollision,
  getMovedWorkspace,
  getRotatedWorkspace,
  updateLeafletBlockLayers,
  updateLeafletBlockRotation,
} from "../../lib/blockUtils";
import { normalizeBlockRotation } from "../../lib/blockTransform";

export function useBlockMover(workspace, setWorkspace, featureGroupRef) {
  function moveBlock(blockId, dx, dy) {
    if (!workspace || !blockId) return false;

    const hasCollision = checkBlockCollision(workspace, blockId, dx, dy);
    if (hasCollision) {
      alert("Distância mínima entre blocos não respeitada!");
      return false;
    }

    const newWorkspace = getMovedWorkspace(workspace, blockId, dx, dy);
    setWorkspace(newWorkspace);
    updateLeafletBlockLayers(featureGroupRef, blockId, dx, dy);
    
    return true;
  }

  function rotateBlock(blockId, rotationDelta) {
    if (!workspace || !blockId) return false;
    const currentRotation = workspace.blockMeta?.[blockId]?.rotation || 0;
    const nextRotation = normalizeBlockRotation(currentRotation + rotationDelta);

    if (checkBlockCollision(workspace, blockId, 0, 0, { rotation: nextRotation })) {
      alert("A rotação não respeita a distância mínima entre blocos.");
      return false;
    }

    const bounds = workspace.blockMeta[blockId]?.bounds;
    const newWorkspace = getRotatedWorkspace(workspace, blockId, rotationDelta);
    if (!bounds || !newWorkspace) return false;

    setWorkspace(newWorkspace);
    updateLeafletBlockRotation(featureGroupRef, blockId, bounds, rotationDelta);
    return true;
  }

  return { moveBlock, rotateBlock };
}