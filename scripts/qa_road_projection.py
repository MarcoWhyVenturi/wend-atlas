"""Validate the active projected routes across browser rasterizers."""

def road_projection_matches(world):
    # Canvas downsampling of the exact author road alpha differs at a few
    # edge pixels on D3D11 (40946) and SwiftShader (40924).
    # Exact source image integrity, nine bridge positions and road-profile
    # coordinates remain separately asserted; never require GPU bit parity
    # for the diagnostic count, nor permit a missing road layer.
    count = int(world.get_attribute('data-roads') or 0)
    surface = world.get_attribute('data-road-surface')
    assert surface == 'terrain-integrated' and 40900 <= count <= 40980, (surface, count)
    print('Verified projected source roads:', count, 'triangles', flush=True)
    return True
