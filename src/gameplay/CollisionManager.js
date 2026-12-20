export class CollisionManager {
  checkObstacles(playerBox, obstacleBoxes) {
    for (let i = 0; i < obstacleBoxes.length; i++) {
      const entry = obstacleBoxes[i];
      if (playerBox.intersectsBox(entry.box)) {
        return entry.item;
      }
    }
    return null;
  }
}
