function getFeatureId(feature) {
  return feature?.properties?.id ?? feature?.id;
}

function isVerticalFeature(feature) {
  return ['escada', 'elevador'].includes(feature?.properties?.tipo);
}

function findLinkedFeature(scannedFeature, allFeatures) {
  const connection = scannedFeature?.properties?.conectaPara;
  if (connection) {
    const connectionId = String(connection);
    const byId = allFeatures.find((feature) => (
      isVerticalFeature(feature) &&
      String(getFeatureId(feature) ?? '') === connectionId
    ));
    if (byId) return byId;

    const byName = allFeatures.find((feature) => (
      isVerticalFeature(feature) &&
      String(feature.properties?.name ?? '') === connectionId
    ));
    if (byName) return byName;
  }

  const scannedId = String(getFeatureId(scannedFeature) ?? '');
  const scannedName = String(scannedFeature?.properties?.name ?? '');
  return allFeatures.find((feature) => {
    if (!isVerticalFeature(feature)) return false;
    const featureConnection = String(feature.properties?.conectaPara ?? '');
    return Boolean(featureConnection) && (
      (Boolean(scannedId) && featureConnection === scannedId) ||
      (Boolean(scannedName) && featureConnection === scannedName)
    );
  });
}

export function findQrFeature(allFeatures, poiId, blockId) {
  const matches = allFeatures.filter((feature) => (
    String(getFeatureId(feature) ?? '') === String(poiId)
  ));
  if (!blockId) return matches[0];
  return matches.find((feature) => (
    String(feature.properties?.blockId ?? '') === String(blockId)
  )) || matches[0];
}

export function resolveCheckpointOrigin(scannedFeature, allFeatures, savedDestination) {
  const scannedBlockId = scannedFeature?.properties?.blockId || null;
  const defaultResult = {
    feature: scannedFeature,
    blockId: scannedBlockId,
    isConnectedCheckpoint: false,
  };

  if (!savedDestination || !isVerticalFeature(scannedFeature)) {
    return defaultResult;
  }

  const connectedFeature = findLinkedFeature(scannedFeature, allFeatures);
  const destinationId = savedDestination.id ?? getFeatureId(savedDestination.feature);
  const savedDestinationFeature = savedDestination.feature;
  const destinationFeature = savedDestinationFeature?.properties?.blockId
    ? savedDestinationFeature
    : allFeatures.find(
      (feature) => String(getFeatureId(feature) ?? '') === String(destinationId ?? '')
    ) || savedDestinationFeature;
  const destinationBlockId = destinationFeature?.properties?.blockId;
  const connectedBlockId = connectedFeature?.properties?.blockId;

  if (
    !connectedFeature ||
    !connectedBlockId ||
    String(destinationBlockId) !== String(connectedBlockId)
  ) {
    return defaultResult;
  }

  return {
    feature: connectedFeature,
    blockId: connectedBlockId,
    isConnectedCheckpoint: true,
  };
}
